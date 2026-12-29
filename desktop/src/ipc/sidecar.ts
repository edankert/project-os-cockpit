// Python sidecar lifecycle (TASK-0061).
//
// One project_os_cockpit child process per workspace window:
//
//   1. Pick a free port in 8765–8865 via portfinder.
//   2. spawn(python, ['-m', 'project_os_cockpit', '<docs>', '--port', ...,
//                     '--bind', '127.0.0.1', '--no-open'],
//          env={ COCKPIT_DESKTOP: '1', PYTHONUNBUFFERED: '1' }).
//   3. Poll GET /healthz until 200 (or 10s timeout).
//   4. Tell the renderer the URL is ready; the renderer mounts it in
//      the iframe.
//   5. On window close or workspace switch: SIGTERM, wait 3s, SIGKILL.
//
// The Python interpreter is resolved via:
//   COCKPIT_DESKTOP_PYTHON env var — explicit override, used during
//                                    development (e.g. `.venv/bin/python`)
//   'python3' on PATH             — fallback
// TASK-0062 replaces this with a bundled python-build-standalone runtime
// shipped inside the .app, so the user never needs a system Python.

import { BrowserWindow, app, ipcMain } from 'electron';
import { ChildProcess, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';

import { getPortPromise } from 'portfinder';

import { getWorkspace, markOpened } from './workspaces';
import { subscribeAgentFocus, unsubscribeAgentFocus } from './agent-focus';
import { mainModelEnv, setSidecarUrl } from './agent-instrument';
import { refreshNeedsElsewhere } from './needs-elsewhere';
import { unwatchApprovals, watchApprovals } from './approvals';
import type {
  SidecarExitedPayload,
  SidecarFailedPayload,
  SidecarReadyPayload,
  Workspace,
} from '../types';

interface SidecarRecord {
  workspaceId: string;
  windowId: number;     // window currently bound to receive this sidecar's events
  process: ChildProcess;
  port: number;
  url: string;
  stderrTail: string[];
  /** The secret this sidecar requires to answer a permission prompt or to
   *  hand a prompt to a Claude session (FEAT-0159 / TASK-0664). Made per
   *  spawn, written to the child's stdin, held here only. */
  secret: string;
}

// workspaceId → record. Sidecars are per-workspace, not per-window:
// switching workspace inside the same window REUSES the running sidecar
// rather than killing + respawning. This avoids burning through the
// 100-port range (8765–8865) — each switch used to leak a port into
// TIME_WAIT for ~30–120 s on macOS, exhausting the range fast.
// Sidecars only die on explicit dispose, natural crash, or app exit.
const sidecars = new Map<string, SidecarRecord>();

/** The Python interpreter to run the cockpit package with.
 *
 *  Exported for FEAT-0028's cold-workspace pass, which spawns
 *  `python -m project_os_cockpit.fleet_validate`: resolving the
 *  interpreter a second way is a path that could drift from the one
 *  the sidecars actually run under.
 */
export function pythonExecutable(): string {
  // 1. Explicit override (development — e.g. point at `.venv/bin/python`).
  if (process.env.COCKPIT_DESKTOP_PYTHON) {
    return process.env.COCKPIT_DESKTOP_PYTHON;
  }
  // 2. Bundled python-build-standalone runtime (TASK-0062).
  const bundled = bundledPythonPath();
  if (bundled) return bundled;
  // 3. System python3 as last resort. After TASK-0065 packages the .app
  // with a bundled runtime, this branch should not fire in production.
  return 'python3';
}

function bundledPythonPath(): string | null {
  const archKey = `${process.platform}-${process.arch}`;
  const relSuffix = process.platform === 'win32'
    ? path.join('python-runtime', archKey, 'python', 'python.exe')
    : path.join('python-runtime', archKey, 'python', 'bin', 'python3');
  // In dev: `<desktop-package>/python-runtime/<arch>/python/…`.
  // In packaged app: same layout under `<resourcesPath>`.
  const candidates = [
    path.join(app.getAppPath(), relSuffix),
    process.resourcesPath
      ? path.join(process.resourcesPath, relSuffix)
      : null,
  ].filter((p): p is string => Boolean(p));
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/** The built renderer directory, or null if it cannot be found.
 *
 *  Design artifacts link `renderer.css` from here to show real widgets
 *  (TASK-0227). `main.ts` loads `renderer/index.html` relative to `__dirname`,
 *  so the same base is the one place that already knows where the build lands
 *  — deriving it a second way would be a path that could drift from the one
 *  the window actually loads.
 */
function shellAssetsPath(): string | null {
  const dir = path.join(__dirname, '..', 'renderer');
  return existsSync(path.join(dir, 'renderer.css')) ? dir : null;
}

function send(
  window: BrowserWindow | null,
  ev: { kind: string; payload?: unknown },
): void {
  if (!window || window.isDestroyed()) return;
  window.webContents.send('sidecar:event', ev);
}

/** What one `/healthz` answer says (TASK-0784): the process the shell
 *  started (`ours`), some other process on the same port (`other`), or
 *  nothing yet (`none`). Two sidecars started at the same moment can be given
 *  the same port, and the one that bound it answers for both until the other
 *  exits, so a 200 alone does not mean this child is ready. */
export function healthOf(status: number | undefined, body: string, pid: number | undefined): 'ours' | 'other' | 'none' {
  if (status !== 200) return 'none';
  try {
    const data = JSON.parse(body) as { service?: string; pid?: number };
    return data?.service === 'project-os-cockpit' && pid !== undefined && data.pid === pid ? 'ours' : 'other';
  } catch {
    return 'other';
  }
}

/** Wait until `child` answers `/healthz` on `port` as itself. `exited` when
 *  it died first, which is what losing the port to another process looks
 *  like; `timeout` after `timeoutMs`. */
async function pollHealthz(port: number, child: ChildProcess, timeoutMs = 10_000): Promise<'ready' | 'exited' | 'timeout'> {
  const deadline = Date.now() + timeoutMs;
  const gone = () => child.exitCode != null || child.signalCode != null;
  while (Date.now() < deadline) {
    if (gone()) return 'exited';
    const health = await new Promise<'ours' | 'other' | 'none'>((resolve) => {
      const req = http.get(
        { host: '127.0.0.1', port, path: '/healthz', timeout: 1000 },
        (res) => {
          let body = '';
          res.setEncoding('utf-8');
          res.on('data', (c: string) => { body += c; });
          res.on('end', () => resolve(healthOf(res.statusCode, body, child.pid)));
          res.on('error', () => resolve('none'));
        },
      );
      req.on('error', () => resolve('none'));
      req.on('timeout', () => {
        req.destroy();
        resolve('none');
      });
    });
    if (health === 'ours') return gone() ? 'exited' : 'ready';
    await new Promise((r) => setTimeout(r, 200));
  }
  return gone() ? 'exited' : 'timeout';
}

/** How many ports a sidecar is tried on before the shell reports it failed
 *  (TASK-0784). */
const SPAWN_TRIES = 3;

function killProcess(proc: ChildProcess): void {
  if (proc.exitCode != null || proc.signalCode != null) return;
  try {
    proc.kill('SIGTERM');
  } catch {
    /* already gone */
  }
  const timer = setTimeout(() => {
    if (proc.exitCode == null && proc.signalCode == null) {
      try {
        proc.kill('SIGKILL');
      } catch {
        /* already gone */
      }
    }
  }, 3000);
  proc.once('exit', () => clearTimeout(timer));
}

function killSidecarFor(workspaceId: string): void {
  const record = sidecars.get(workspaceId);
  if (!record) return;
  sidecars.delete(workspaceId);
  const window = BrowserWindow.fromId(record.windowId);
  if (window) unsubscribeAgentFocus(window);
  killProcess(record.process);
}

/** `background`: start the sidecar of a project that is not being opened, so
 *  its live Claude session can be answered from its card (FEAT-0171). It
 *  does not mark the project opened, does nothing if a sidecar runs already,
 *  and reports a failure to the log rather than to the page on screen. */
interface SpawnOptions { background?: boolean }

async function spawnSidecar(
  workspace: Workspace,
  window: BrowserWindow,
  opts: SpawnOptions = {},
): Promise<void> {
  // If a sidecar already exists for this workspace AND its process is
  // still alive, re-bind the window and re-emit `ready` so the renderer
  // picks up where it left off. No new spawn → no new port consumed.
  const existing = sidecars.get(workspace.id);
  if (existing && existing.process.exitCode == null && existing.process.signalCode == null) {
    if (opts.background) return;
    existing.windowId = window.id;
    subscribeAgentFocus(window, existing.url, workspace.id);
    setSidecarUrl(workspace.id, existing.url);
    refreshNeedsElsewhere();
    void markOpened(workspace.id);
    send(window, {
      kind: 'ready',
      payload: {
        workspaceId: workspace.id,
        port: existing.port,
        url: existing.url,
      } satisfies SidecarReadyPayload,
    });
    return;
  }
  // Drop any dead-but-still-tracked record so we re-spawn cleanly.
  if (existing) sidecars.delete(workspace.id);

  const py = pythonExecutable();
  const docsDir = path.join(workspace.root, 'docs');
  const secret = randomBytes(32).toString('hex');

  // Each try picks a port, starts the child and waits for it to answer as
  // itself. A child that exits first lost its port to another process started
  // at the same moment, and is started again on a new one (TASK-0784).
  let child: ChildProcess | null = null;
  let port = 0;
  let url = '';
  let stderrTail: string[] = [];
  let record: SidecarRecord | null = null;
  let outcome: 'ready' | 'exited' | 'timeout' = 'timeout';
  for (let attempt = 1; attempt <= SPAWN_TRIES; attempt++) {
    // A retry looks from a random port on: others that lost the same port would
    // all find the same next free one, and lose it to each other again (TASK-0853).
    const from = attempt === 1 ? 8765 : 8766 + Math.floor(Math.random() * 90);
    port = await getPortPromise({ port: from, stopPort: 8865 });
    const tail: string[] = [];
    stderrTail = tail;
    const proc = spawn(
      py,
      [
        '-m', 'project_os_cockpit',
        docsDir,
        '--port', String(port),
        '--bind', '127.0.0.1',
        '--no-open',
        '--secret-stdin',
        ...(shellAssetsPath() ? ['--shell-assets', shellAssetsPath() as string] : []),
      ],
      {
        cwd: workspace.root,
        env: {
          ...process.env,
          COCKPIT_DESKTOP: '1',
          PYTHONUNBUFFERED: '1',
          // Where the model the cockpit's settings chose is written, so the
          // strip shows no wrong-model warning for it (FEAT-0187).
          ...mainModelEnv(),
        },
        stdio: ['pipe', 'pipe', 'pipe'],
      },
    );
    child = proc;
    // One line, then EOF: the secret travels on stdin, never in argv or the
    // environment, which another process of the same user can read.
    proc.stdin?.on('error', () => { /* the child died first; 'exit' reports it */ });
    proc.stdin?.end(shellLine(secret, workspace.approvalWaitMs));

    proc.stderr?.on('data', (data: Buffer) => {
      for (const line of data.toString('utf-8').split('\n')) {
        if (!line.trim()) continue;
        tail.push(line);
        if (tail.length > 50) tail.shift();
      }
    });

    url = `http://127.0.0.1:${port}`;
    record = {
      workspaceId: workspace.id,
      windowId: window.id,
      process: proc,
      port,
      url,
      stderrTail: tail,
      secret,
    };
    // Register before health check so a window-close during the poll
    // still tears down the child via shutdownAllSidecars().
    sidecars.set(workspace.id, record);

    outcome = await pollHealthz(port, proc);
    // Torn down while it started: nothing more to do.
    if (sidecars.get(workspace.id) !== record) {
      killProcess(proc);
      return;
    }
    if (outcome !== 'exited') break;
  }
  if (!child || !record) return;
  const started = child;
  const live = record;

  const onExit = (code: number | null, signal: NodeJS.Signals | null): void => {
    if (sidecars.get(workspace.id) === live) sidecars.delete(workspace.id);
    refreshNeedsElsewhere();
    unwatchApprovals(workspace.id);
    const target = BrowserWindow.fromId(live.windowId);
    const payload: SidecarExitedPayload = {
      workspaceId: workspace.id,
      code,
      signal,
    };
    send(target, { kind: 'exited', payload });
  };
  if (started.exitCode != null || started.signalCode != null) sidecars.delete(workspace.id);
  else started.on('exit', onExit);

  if (outcome !== 'ready') {
    // If the process died before becoming healthy, surface that as a
    // 'failed' rather than a misleading 'exited'.
    const payload: SidecarFailedPayload = {
      workspaceId: workspace.id,
      reason: outcome === 'exited'
        ? `sidecar exited before becoming healthy, on ${SPAWN_TRIES} ports`
        : 'sidecar did not respond to /healthz within 10s',
      stderrTail: stderrTail.slice(-10).join('\n') || undefined,
    };
    if (opts.background) console.warn(`[sidecar] ${workspace.id}: ${payload.reason}`);
    else send(window, { kind: 'failed', payload });
    killProcess(started);
    return;
  }

  // The window has one focus subscription, and subscribing drops the one it
  // had. A background start must leave it on the project on screen, or
  // `cockpit focus` there stops moving the window and this project's moves
  // it instead (TASK-0802). Opening this project later subscribes it.
  if (!opts.background) {
    await markOpened(workspace.id);
    subscribeAgentFocus(window, url, workspace.id);
  }
  // Point the instrumentation scripts (FEAT-0019) at the live sidecar.
  setSidecarUrl(workspace.id, url);
  // Every terminal's count of the other projects now includes this one live
  // (FEAT-0157).
  refreshNeedsElsewhere();
  // Its permission prompts reach the Needs you panel whichever project is on
  // screen (FEAT-0159).
  watchApprovals(workspace.id, url);
  const readyPayload: SidecarReadyPayload = {
    workspaceId: workspace.id,
    port,
    url,
  };
  send(window, { kind: 'ready', payload: readyPayload });
}

/** Start a project's sidecar without opening it (FEAT-0171, TASK-0755). */
export function startSidecarInBackground(workspace: Workspace, window: BrowserWindow): Promise<void> {
  return spawnSidecar(workspace, window, { background: true });
}

/** Whether a workspace's sidecar process is running. */
export function hasLiveSidecar(workspaceId: string): boolean {
  return sidecarUrlFor(workspaceId) !== null;
}

/** The approval wait the sidecar is given (FEAT-0159). `null`, no limit,
 *  unless the workspace sets a number, which is clamped to 0..30000; 0 turns
 *  cockpit answering off. The default was 5000 until TASK-0752 (Edwin,
 *  2026-10-29: "not sure why we would want this"). */
export function approvalWaitMs(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(30000, Math.round(value)));
}

/** The one line the shell writes to a sidecar's stdin at spawn (TASK-0664). */
export function shellLine(secret: string, waitMs: unknown): string {
  return JSON.stringify({ secret, approval_wait_ms: approvalWaitMs(waitMs) }) + '\n';
}

/** The secret of a workspace's live sidecar, for a request from the main
 *  process only. Never sent to a renderer, a terminal or the plugin. */
export function sidecarSecretFor(workspaceId: string): string | null {
  const rec = sidecars.get(workspaceId);
  if (!rec) return null;
  if (rec.process.exitCode != null || rec.process.signalCode != null) return null;
  return rec.secret;
}

/** Live sidecar base URL for a workspace, or null (FEAT-0025). */
export function sidecarUrlFor(workspaceId: string): string | null {
  const rec = sidecars.get(workspaceId);
  if (!rec) return null;
  if (rec.process.exitCode != null || rec.process.signalCode != null) return null;
  return rec.url;
}

export function shutdownAllSidecars(): void {
  for (const record of sidecars.values()) {
    killProcess(record.process);
  }
  sidecars.clear();
}

interface SidecarIpcDeps {
  getActiveWindow: () => BrowserWindow | null;
}

export function registerSidecarIpc(deps: SidecarIpcDeps): void {
  ipcMain.handle(
    'workspaces:open',
    async (_evt, id: string): Promise<{ ok: boolean; error?: string }> => {
      const workspace = getWorkspace(id);
      if (!workspace) {
        return { ok: false, error: `unknown workspace: ${id}` };
      }
      const window = deps.getActiveWindow();
      if (!window) {
        return { ok: false, error: 'no active window' };
      }

      // Sidecars persist per-workspace (FEAT-0015 fix): switching back
      // to a previously-opened workspace reuses its running sidecar
      // instead of spawning a fresh process. spawnSidecar() is
      // idempotent — it returns early after re-emitting `ready` when
      // a live record already exists.
      spawnSidecar(workspace, window).catch((err: unknown) => {
        const payload: SidecarFailedPayload = {
          workspaceId: workspace.id,
          reason: String(err),
        };
        send(window, { kind: 'failed', payload });
      });

      return { ok: true };
    },
  );
}

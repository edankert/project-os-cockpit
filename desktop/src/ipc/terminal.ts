// Native terminal pane backend (TASK-0063 + TASK-0104).
//
// One node-pty per workspace, keyed by workspaceId. PTYs persist
// across workspace switches in the renderer — switching tabs does NOT
// kill the shell — so the user keeps long-running REPLs / dev servers
// alive while flipping between projects.
//
// Each PTY records its output into a small ring-buffered backlog
// (~256 KB), so when the renderer reattaches (`terminal:attach`) it
// can rewrite the xterm with the last backlog and resume in-place.
//
// PTYs are owned by main; the renderer is a view.
//
// Survivability (ISS-0008 / TASK-0144): when tmux ≥ 3.2 is available,
// the PTY is a tmux *client* attached to a named session on a
// dedicated socket (`-L cockpit`) — the tmux server owns the shell.
// App death (crash, kill, quit) only detaches the client; the next
// launch runs `new-session -A` and lands back in the still-running
// session, so an in-flight claude/codex keeps working across app
// restarts. Explicit dispose kills the session too; app shutdown
// deliberately does NOT — that asymmetry is the feature. Without
// tmux we fall back to the previous direct spawn (PTY dies with the
// app) and print a resume hint when the last session died unclean
// (TASK-0145). COCKPIT_NO_TMUX=1 forces the fallback.

import { BrowserWindow, app, ipcMain } from 'electron';
import { execFile, execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as pty from 'node-pty';

import { claudePluginDir, ensureInstrumentation } from './agent-instrument';

const BACKLOG_MAX_BYTES = 256 * 1024;  // 256 KB scrollback per workspace

interface PtyRecord {
  workspaceId: string;
  windowId: number;     // window that owns the renderer the data is fanned to
  pty: pty.IPty;
  /** Chunks since spawn, capped at BACKLOG_MAX_BYTES total. */
  backlog: string[];
  backlogBytes: number;
  /** True when this PTY is a tmux client (session survives us). */
  viaTmux: boolean;
}

const ptys = new Map<string, PtyRecord>();
const historyOperations = new Map<string, Promise<void>>();

// ---- tmux backing (ISS-0008 / TASK-0144) ----

const TMUX_SOCKET = 'cockpit';
let tmuxResolved: string | null | undefined; // undefined = not yet probed

/** Locate a tmux ≥ 3.2 binary (3.2 introduced `new-session -e`, which
 * we need for per-session instrumentation env). GUI apps don't get the
 * user's shell PATH, so probe the common install locations too. */
function tmuxBinary(): string | null {
  if (process.env.COCKPIT_NO_TMUX) return null;
  if (tmuxResolved !== undefined) return tmuxResolved;
  const candidates = [
    '/opt/homebrew/bin/tmux',
    '/usr/local/bin/tmux',
    '/usr/bin/tmux',
    ...(process.env.PATH || '').split(':').filter(Boolean).map((d) => path.join(d, 'tmux')),
  ];
  tmuxResolved = null;
  for (const cand of candidates) {
    try {
      if (!fs.existsSync(cand)) continue;
      const out = execFileSync(cand, ['-V'], { encoding: 'utf-8', timeout: 3000 }).trim();
      const m = /tmux\s+(\d+)\.(\d+)/.exec(out);
      if (!m) continue;
      const major = Number(m[1]);
      const minor = Number(m[2]);
      if (major > 3 || (major === 3 && minor >= 2)) {
        tmuxResolved = cand;
        break;
      }
    } catch { /* unusable candidate — try the next */ }
  }
  return tmuxResolved;
}

export function tmuxSessionName(workspaceId: string): string {
  return `cockpit-${workspaceId.replace(/[^A-Za-z0-9_-]/g, '-')}`.slice(0, 48);
}

/** Minimal generated config on our dedicated socket so the user's own
 * ~/.tmux.conf, status bar, and sessions are never touched. */
function ensureTmuxConf(): string {
  const dir = path.join(app.getPath('userData'), 'instrument');
  fs.mkdirSync(dir, { recursive: true });
  const conf = path.join(dir, 'cockpit.tmux.conf');
  fs.writeFileSync(conf, [
    'set -g status off',
    'set -g history-limit 100000',
    'set -sg escape-time 10',
    'set -g default-terminal "screen-256color"',
    'setw -g aggressive-resize on',
    '',
  ].join('\n'), 'utf-8');
  return conf;
}

// ---- inherited environment (ISS-0319 / TASK-0652) ----
//
// The app may itself be started from a Claude session in a cockpit
// terminal. Its environment then carries that session's identity and that
// terminal's instrumentation, and a tmux server started by it copies them
// into its global environment and hands them to every session it creates
// afterwards, for as long as the server lives. Every Claude started in a
// cockpit terminal was then told it was the other session's child, and
// with COCKPIT_NO_INSTRUMENT=1 a new terminal still loaded another
// workspace's generated .zshrc, plugin included.

/** What Claude Code sets for its own child processes (observed on
 * 2.1.292: a session started from a clean shell passed exactly these). */
const CLAUDE_SESSION_VARIABLES = new Set([
  'CLAUDECODE',
  'CLAUDE_PID',
  'CLAUDE_EFFORT',
  'CLAUDE_CODE_ENTRYPOINT',
  'CLAUDE_CODE_CHILD_SESSION',
  'CLAUDE_CODE_SESSION_ID',
  'CLAUDE_CODE_SESSION_ATTENDED',
  'CLAUDE_CODE_EXECPATH',
  'CLAUDE_CODE_MAX_OUTPUT_TOKENS',
  'CLAUDE_CODE_MESSAGING_SOCKET',
  'CLAUDE_CODE_MESSAGING_TOKEN',
  'AI_AGENT',
]);

/** Set beside CLAUDE_CODE_EXPERIMENTAL_CODE_MODE when a cockpit shell supplied its 1 (FEAT-0185). */
const CODE_MODE_MARKER = 'COCKPIT_CODE_MODE_DEFAULT';

/** Set beside ANTHROPIC_MODEL, to the same value, when a cockpit shell
 *  exported the model the cockpit's settings chose (FEAT-0187). */
const MAIN_MODEL_MARKER = 'COCKPIT_ANTHROPIC_MODEL';

/**
 * What an inherited variable should become in a new terminal: `undefined`
 * to drop it, otherwise the value to keep. Drops a Claude session's
 * variables, tmux's own, and instrumentation that points into the
 * cockpit's instrument folder; removes only the cockpit plugin from
 * CLAUDE_CODE_PLUGIN_DIRS, keeping the person's own entries. Drops the
 * Code Mode switch only when `codeModeByCockpit` says a cockpit shell
 * supplied it (COCKPIT_CODE_MODE_DEFAULT, FEAT-0185) and it still holds
 * that 1; a value the person set, even by hand after the shell started,
 * is kept. Drops ANTHROPIC_MODEL in the same way: only when
 * `mainModelByCockpit`, the marker's value (COCKPIT_ANTHROPIC_MODEL,
 * FEAT-0187), is the same model; a model the person set is kept.
 */
export function inheritedValue(
  name: string,
  value: string,
  instrumentRoot: string,
  pluginDir: string | undefined,
  codeModeByCockpit = false,
  mainModelByCockpit?: string,
): string | undefined {
  if (CLAUDE_SESSION_VARIABLES.has(name)) return undefined;
  if (name === CODE_MODE_MARKER) return undefined;
  if (name === 'CLAUDE_CODE_EXPERIMENTAL_CODE_MODE' && codeModeByCockpit && value === '1') return undefined;
  if (name === MAIN_MODEL_MARKER) return undefined;
  if (name === 'ANTHROPIC_MODEL' && mainModelByCockpit !== undefined && value === mainModelByCockpit) return undefined;
  if (name === 'TMUX' || name === 'TMUX_PANE') return undefined;
  if ((name === 'ZDOTDIR' || name === 'COCKPIT_INSTRUMENT_DIR')
    && (value === instrumentRoot || value.startsWith(instrumentRoot + path.sep))) return undefined;
  if (name === 'CLAUDE_CODE_PLUGIN_DIRS' && pluginDir) {
    const kept = value.split(':').filter((entry) => entry && entry !== pluginDir);
    return kept.length > 0 ? kept.join(':') : undefined;
  }
  return value;
}

function instrumentRoot(): string {
  return path.join(app.getPath('userData'), 'instrument');
}

/** The app's environment with another session's variables removed. */
function cleanEnv(env: NodeJS.ProcessEnv): Record<string, string> {
  const root = instrumentRoot();
  const plugin = claudePluginDir();
  const out: Record<string, string> = {};
  const byCockpit = env[CODE_MODE_MARKER] !== undefined;
  const modelByCockpit = env[MAIN_MODEL_MARKER];
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined) continue;
    const kept = inheritedValue(name, value, root, plugin, byCockpit, modelByCockpit);
    if (kept !== undefined) out[name] = kept;
  }
  return out;
}

/**
 * Remove the same variables from a running tmux server's global
 * environment. Only sessions created afterwards see the change; sessions
 * already running keep what they started with. No server, no-op.
 */
function cleanTmuxServerEnv(tmux: string): void {
  let listing: string;
  try {
    listing = execFileSync(tmux, ['-L', TMUX_SOCKET, 'show-environment', '-g'],
      { encoding: 'utf-8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return; // no server yet: the cleaned spawn env starts it clean
  }
  const root = instrumentRoot();
  const plugin = claudePluginDir();
  const lines = listing.split('\n');
  const byCockpit = lines.some((line) => line.startsWith(CODE_MODE_MARKER + '='));
  const modelLine = lines.find((line) => line.startsWith(MAIN_MODEL_MARKER + '='));
  const modelByCockpit = modelLine === undefined ? undefined : modelLine.slice(MAIN_MODEL_MARKER.length + 1);
  for (const line of lines) {
    const eq = line.indexOf('=');
    if (eq <= 0 || line.startsWith('-')) continue;
    const name = line.slice(0, eq);
    const value = line.slice(eq + 1);
    const kept = inheritedValue(name, value, root, plugin, byCockpit, modelByCockpit);
    if (kept === value) continue;
    const args = kept === undefined
      ? ['-L', TMUX_SOCKET, 'set-environment', '-g', '-u', name]
      : ['-L', TMUX_SOCKET, 'set-environment', '-g', name, kept];
    try {
      execFileSync(tmux, args, { timeout: 3000, stdio: 'ignore' });
    } catch { /* best effort: the session still gets -e overrides */ }
  }
}

/** Resume hint (TASK-0145): fallback spawns only — if the workspace's
 * session index shows a recent session with no SessionEnd, the shell
 * it ran in died with us. Fan a display-only line to the renderer;
 * nothing is typed into the shell. */
function deathHint(root: string): string | null {
  try {
    const raw = fs.readFileSync(path.join(root, '.cockpit', 'sessions.json'), 'utf-8');
    const data = JSON.parse(raw);
    const sessions = Array.isArray(data) ? data : data?.sessions;
    if (!Array.isArray(sessions)) return null;
    for (const s of sessions) {
      if (!s || typeof s !== 'object' || s.ended) continue;
      const last = Date.parse(s.last_event ?? s.started ?? '');
      if (!Number.isFinite(last) || Date.now() - last > 24 * 3600_000) continue;
      const agent = typeof s.agent === 'string' ? s.agent : 'agent';
      if (agent !== 'claude' || typeof s.session_id !== 'string') continue;
      return `\r\n\x1b[33m⚡ cockpit: a previous claude session died with the app — resume: claude --resume ${s.session_id}\x1b[0m\r\n`;
    }
  } catch { /* no index / unreadable — no hint */ }
  return null;
}

function defaultShell(): string {
  return process.env.SHELL || (process.platform === 'win32' ? 'powershell.exe' : '/bin/zsh');
}

function send(window: BrowserWindow, channel: string, payload: unknown): void {
  if (!window || window.isDestroyed()) return;
  window.webContents.send(channel, payload);
}

function appendBacklog(record: PtyRecord, chunk: string): void {
  record.backlog.push(chunk);
  record.backlogBytes += chunk.length;
  // Drop oldest chunks until we're back under the cap.
  while (record.backlogBytes > BACKLOG_MAX_BYTES && record.backlog.length > 1) {
    const dropped = record.backlog.shift();
    if (dropped) record.backlogBytes -= dropped.length;
  }
}

interface SpawnOpts {
  workspaceId: string;
  cwd?: string;
  cols?: number;
  rows?: number;
}

function spawnPty(window: BrowserWindow, opts: SpawnOpts): PtyRecord {
  // If a PTY already exists for this workspace, hand it back rather
  // than re-spawning. Spawn is idempotent from the renderer's POV.
  const existing = ptys.get(opts.workspaceId);
  if (existing) {
    existing.windowId = window.id;
    return existing;
  }
  const shell = defaultShell();
  const cwd = opts.cwd && opts.cwd.length > 0 ? opts.cwd : os.homedir();
  // Agent instrumentation (FEAT-0019): generated ZDOTDIR wraps
  // claude/codex so sessions started in this PTY feed the sidecar's
  // /api/agent-hook. zsh-only injection — other shells still work,
  // just uninstrumented. COCKPIT_NO_INSTRUMENT=1 disables.
  const instrument = shell.endsWith('zsh')
    ? ensureInstrumentation(opts.workspaceId)
    : null;
  // What this terminal's shell is started with, beyond the app's own.
  // PROJECT_OS_NO_LINE turns off project-os's line above the Claude prompt:
  // the strip above this terminal shows the same facts (FEAT-0162,
  // TASK-0685). It is set with instrumentation off too, because the strip
  // still shows them then.
  const shellEnv: Record<string, string> = {
    PROJECT_OS_NO_LINE: '1',
    ...(instrument ? instrument.env : {}),
  };
  const env = {
    ...cleanEnv(process.env),
    TERM: 'xterm-256color',
    ...shellEnv,
  };
  const tmux = tmuxBinary();
  let proc: pty.IPty;
  if (tmux) {
    // tmux client attach-or-create. Session env (-e) only applies at
    // creation; on reattach the original instrumentation env persists,
    // and COCKPIT_HOOK_URL flows through the hook-env file re-sourced
    // per event, so surviving sessions re-target the new sidecar port
    // after an app restart on their own.
    cleanTmuxServerEnv(tmux);
    const args = [
      '-L', TMUX_SOCKET, '-f', ensureTmuxConf(),
      'new-session', '-A',
      '-s', tmuxSessionName(opts.workspaceId),
      '-c', cwd,
    ];
    for (const [key, value] of Object.entries(shellEnv)) {
      args.push('-e', `${key}=${value}`);
    }
    proc = pty.spawn(tmux, args, {
      name: 'xterm-256color',
      cols: opts.cols ?? 80,
      rows: opts.rows ?? 24,
      cwd,
      env,
    });
  } else {
    proc = pty.spawn(shell, [], {
      name: 'xterm-256color',
      cols: opts.cols ?? 80,
      rows: opts.rows ?? 24,
      cwd,
      env,
    });
  }
  const record: PtyRecord = {
    workspaceId: opts.workspaceId,
    windowId: window.id,
    pty: proc,
    backlog: [],
    backlogBytes: 0,
    viaTmux: Boolean(tmux),
  };
  ptys.set(opts.workspaceId, record);
  if (!tmux) {
    // Fallback shells die with us — surface how to pick the pieces up.
    const hint = deathHint(cwd);
    if (hint) {
      setTimeout(() => {
        if (ptys.get(record.workspaceId) !== record) return;
        appendBacklog(record, hint);
        const target = BrowserWindow.fromId(record.windowId);
        if (target) send(target, 'terminal:data', { workspaceId: record.workspaceId, data: hint });
      }, 700);
    }
  }

  proc.onData((data: string) => {
    appendBacklog(record, data);
    // Always fan to the window that most recently attached, not the
    // window the PTY was originally spawned in — so when the user
    // opens a workspace in a second window, the data lands there.
    const target = BrowserWindow.fromId(record.windowId);
    if (target) send(target, 'terminal:data', { workspaceId: record.workspaceId, data });
  });
  proc.onExit(({ exitCode, signal }) => {
    // Identity guard (same pattern as the deathHint above): a restart
    // disposes then immediately respawns the same workspace, and node-pty's
    // onExit is async — it can fire AFTER the fresh record is installed. If
    // we deleted by key unconditionally we'd remove the new PTY and emit a
    // spurious exit into the fresh console. Only act if this is still the
    // current record (TASK-0187).
    if (ptys.get(record.workspaceId) !== record) return;
    ptys.delete(record.workspaceId);
    historyOperations.delete(record.workspaceId);
    const target = BrowserWindow.fromId(record.windowId);
    if (target) send(target, 'terminal:exit', { workspaceId: record.workspaceId, exitCode, signal });
  });
  return record;
}

async function killPty(workspaceId: string): Promise<void> {
  const record = ptys.get(workspaceId);
  if (!record) return;
  ptys.delete(workspaceId);
  historyOperations.delete(workspaceId);
  try { record.pty.kill(); } catch { /* already gone */ }
  // Explicit dispose means "close this terminal", so the backing tmux
  // session goes too — otherwise it would linger invisibly forever. AWAIT
  // the kill so the wedged session is provably gone before any respawn: a
  // restart's `tmux new-session -A` (attach-if-exists) would otherwise race
  // the async kill and reattach the very session we're trying to destroy
  // (TASK-0187).
  if (record.viaTmux) {
    const tmux = tmuxBinary();
    if (tmux) {
      await new Promise<void>((resolve) => {
        execFile(tmux, ['-L', TMUX_SOCKET, 'kill-session', '-t', tmuxSessionName(workspaceId)],
          { timeout: 3000 },
          () => resolve() /* best-effort — session may already be gone / hung */);
      });
    }
  }
}

/** Type into a workspace's PTY regardless of which window shows it
 * (FEAT-0025 dispatch delivery). Returns false when no PTY exists. */
export function writeToPty(workspaceId: string, data: string): boolean {
  const record = ptys.get(workspaceId);
  if (!record) return false;
  record.pty.write(data);
  return true;
}

export function hasPty(workspaceId: string): boolean {
  return ptys.has(workspaceId);
}

/** The program in the foreground of a workspace's terminal, as tmux names
 *  it (`zsh`, `codex`, or Claude Code's version number), or node-pty's
 *  process name without tmux. Null when there is no terminal or it cannot
 *  be read. A dispatch reads this before typing (TASK-0660): a hook reports
 *  a session only once it has run, and Codex's first hook waits for the
 *  first turn. */
export function foregroundCommand(workspaceId: string): Promise<string | null> {
  const record = ptys.get(workspaceId);
  if (!record) return Promise.resolve(null);
  const tmux = tmuxBinary();
  if (!record.viaTmux || !tmux) {
    try { return Promise.resolve(record.pty.process || null); } catch { return Promise.resolve(null); }
  }
  return new Promise((resolve) => {
    execFile(tmux,
      ['-L', TMUX_SOCKET, 'display-message', '-p', '-t', tmuxSessionName(workspaceId),
        '#{pane_current_command}'],
      { timeout: 3000 },
      (err, stdout) => resolve(err ? null : (String(stdout).trim() || null)));
  });
}

/** Every pane on the cockpit's tmux socket: its session's name and the
 *  pid of the shell it runs (FEAT-0171). Empty when tmux is missing or no
 *  server runs. */
export function listTmuxPanes(): Promise<{ session: string; pid: number }[]> {
  const tmux = tmuxBinary();
  if (!tmux) return Promise.resolve([]);
  return new Promise((resolve) => {
    execFile(tmux, ['-L', TMUX_SOCKET, 'list-panes', '-a', '-F', '#{session_name} #{pane_pid}'],
      { timeout: 3000 },
      (err, stdout) => {
        if (err) { resolve([]); return; }
        resolve(String(stdout).split('\n').map((line) => {
          const [session, pid] = line.trim().split(' ');
          return { session, pid: Number(pid) };
        }).filter((p) => p.session && Number.isInteger(p.pid) && p.pid > 0));
      });
  });
}

/** True when the workspace terminal survives app death (quit-guard
 * input, TASK-0145). */
export function isTmuxBacked(workspaceId: string): boolean {
  return ptys.get(workspaceId)?.viaTmux ?? false;
}

export function shutdownAllTerminals(): void {
  // Kills only our PTYs. For tmux-backed terminals that's just the
  // client — the session (and any agent inside it) keeps running and
  // the next launch reattaches (ISS-0008).
  for (const record of ptys.values()) {
    try { record.pty.kill(); } catch { /* already gone */ }
  }
  ptys.clear();
  historyOperations.clear();
}

/** Serialize wheel commands so quick gestures keep their order. */
function runHistoryCommand(
  record: PtyRecord, lines = 0, fromWheel = false,
): Promise<{ ok: boolean; error?: string }> {
  const workspaceId = record.workspaceId;
  const previous = historyOperations.get(workspaceId) ?? Promise.resolve();
  const result = previous.then(async () => {
    if (ptys.get(workspaceId) !== record) {
      return { ok: false, error: 'console is no longer attached' };
    }
    const tmux = tmuxBinary();
    if (!tmux || !record.viaTmux) {
      return { ok: false, error: 'console history requires tmux' };
    }
    const target = tmuxSessionName(workspaceId);
    const runTmux = (args: string[]): Promise<{ ok: boolean; error?: string }> =>
      new Promise((resolve) => {
        execFile(tmux, args, { timeout: 3000 },
          (err) => resolve(err
            ? { ok: false, error: 'could not scroll console' }
            : { ok: true }));
      });
    if (fromWheel) {
      // An alternate-screen program that has not enabled mouse input still
      // expects xterm's wheel-as-arrow behavior. tmux knows whether the pane
      // itself is in that screen; xterm only sees tmux's outer screen.
      const paneState = await new Promise<string | null>((resolve) => {
        execFile(tmux,
          ['-L', TMUX_SOCKET, 'display-message', '-p', '-t', target,
            '#{alternate_on} #{mouse_any_flag} #{pane_mode}'],
          { timeout: 3000 },
          (err, stdout) => resolve(err ? null : stdout.trim()));
      });
      if (paneState === null) return { ok: false, error: 'could not read console state' };
      const [alternateOn, mouseRequested, paneMode] = paneState.split(' ');
      if (paneMode !== 'copy-mode'
        && (alternateOn === '1' || mouseRequested === '1' || Boolean(paneMode))) {
        return runTmux(['-L', TMUX_SOCKET, 'send-keys', '-t', target,
          '-N', String(Math.abs(lines)), lines < 0 ? 'Up' : 'Down']);
      }
    }
    const args = ['-L', TMUX_SOCKET, 'copy-mode', '-e', '-t', target];
    if (lines !== 0) {
      args.push(';', 'send-keys', '-X', '-t', target, '-N', String(Math.abs(lines)),
        lines < 0 ? 'scroll-up' : 'scroll-down');
    }
    return runTmux(args);
  });
  historyOperations.set(workspaceId, result.then(() => undefined, () => undefined));
  return result;
}

interface TerminalIpcDeps {
  getActiveWindow: () => BrowserWindow | null;
}

export function registerTerminalIpc(_deps: TerminalIpcDeps): void {
  ipcMain.handle('terminal:spawn', (evt, opts: SpawnOpts) => {
    const window = BrowserWindow.fromWebContents(evt.sender);
    if (!window) return { ok: false, error: 'no window' };
    if (!opts?.workspaceId) return { ok: false, error: 'workspaceId required' };
    const record = spawnPty(window, opts);
    return { ok: true, viaTmux: record.viaTmux };
  });

  // Attach: re-bind the named PTY to this window and return the
  // backlog so the renderer can rewrite the xterm in-place.
  ipcMain.handle('terminal:attach', async (evt, payload: { workspaceId: string }) => {
    const window = BrowserWindow.fromWebContents(evt.sender);
    if (!window) return { ok: false, error: 'no window', backlog: '' };
    const record = ptys.get(payload.workspaceId);
    if (!record) return { ok: false, error: 'no pty', backlog: '' };
    record.windowId = window.id;
    let mouseRequested: boolean | null = null;
    if (record.viaTmux) {
      const tmux = tmuxBinary();
      if (tmux) {
        mouseRequested = await new Promise<boolean | null>((resolve) => {
          execFile(tmux,
            ['-L', TMUX_SOCKET, 'display-message', '-p', '-t',
              tmuxSessionName(record.workspaceId), '#{mouse_any_flag}'],
            { timeout: 3000 },
            (err, stdout) => {
              const value = stdout.trim();
              resolve(err || (value !== '0' && value !== '1') ? null : value === '1');
            });
        });
      }
    }
    return { ok: true, backlog: record.backlog.join(''), viaTmux: record.viaTmux,
      mouseRequested };
  });

  // The outer tmux client uses xterm's alternate buffer, so xterm's own
  // scrollback cannot show the persistent pane history. The explicit action
  // works even when the program inside has claimed mouse input.
  ipcMain.handle('terminal:history', async (evt, payload: { workspaceId: string }) => {
    const window = BrowserWindow.fromWebContents(evt.sender);
    const record = ptys.get(payload?.workspaceId);
    if (!window || !record || record.windowId !== window.id) {
      return { ok: false, error: 'no attached console' };
    }
    return runHistoryCommand(record);
  });

  ipcMain.handle('terminal:scroll-history', async (evt, payload: { workspaceId: string; lines: number }) => {
    const window = BrowserWindow.fromWebContents(evt.sender);
    const record = ptys.get(payload?.workspaceId);
    if (!window || !record || record.windowId !== window.id) {
      return { ok: false, error: 'no attached console' };
    }
    const lines = payload?.lines;
    if (!Number.isInteger(lines) || lines === 0 || Math.abs(lines) > 60) {
      return { ok: false, error: 'invalid scroll amount' };
    }
    return runHistoryCommand(record, lines, true);
  });

  ipcMain.on('terminal:input', (_evt, payload: { workspaceId: string; data: string }) => {
    const record = ptys.get(payload?.workspaceId);
    if (!record) return;
    record.pty.write(payload.data);
  });

  ipcMain.on('terminal:resize', (_evt, payload: { workspaceId: string; cols: number; rows: number }) => {
    const record = ptys.get(payload?.workspaceId);
    if (!record) return;
    try { record.pty.resize(payload.cols, payload.rows); }
    catch { /* PTY may have already died; ignore */ }
  });

  ipcMain.handle('terminal:dispose', async (_evt, payload: { workspaceId: string }) => {
    if (!payload?.workspaceId) return { ok: false };
    await killPty(payload.workspaceId);
    return { ok: true };
  });
}

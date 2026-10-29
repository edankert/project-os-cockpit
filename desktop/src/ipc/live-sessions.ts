// A project with a live Claude session has a sidecar, opened or not
// (FEAT-0171, TASK-0755; DES-0018 D9).
//
// A sidecar used to start only when its project was opened in the window.
// The cockpit's terminals are tmux sessions that outlive the app, so after a
// restart a project could have Claude running and no sidecar. Its permission
// prompts then went straight to its terminal, and its card could not show
// them, because the plugin offers a prompt to the sidecar and there was none.
//
// **Where a live session is found.** tmux names a pane's foreground command
// by the process title, and Claude Code sets that to its version (`2.1.310`),
// so `pane_current_command` cannot say which panes run Claude. `ps` still
// reports the executable as `claude`. So each pane's shell pid comes from
// tmux, and the process table says whether a `claude` runs under it.
// Measured 2026-10-29: 8 of 11 cockpit panes ran Claude, each a direct child
// of the pane's shell.
//
// Codex is left out: its prompts cannot be answered from the cockpit.

import { BrowserWindow } from 'electron';
import { execFile } from 'node:child_process';
import * as path from 'node:path';

import { hasLiveSidecar, startSidecarInBackground } from './sidecar';
import { listTmuxPanes, tmuxSessionName } from './terminal';
import { getAllWorkspaces } from './workspaces';

export interface Proc { pid: number; ppid: number; comm: string }

/** First look after start-up, once the open project's sidecar has started. */
const FIRST_MS = 4000;
/** Then this often, for a session started in a project with no sidecar. */
const EVERY_MS = 30000;

/** The ids of the workspaces whose tmux pane runs `claude` somewhere under
 *  its shell. Pure, so the selection is tested without tmux or ps. */
export function workspacesWithLiveClaude(
  panes: { session: string; pid: number }[],
  procs: Proc[],
  workspaceIds: string[],
  sessionName: (id: string) => string = tmuxSessionName,
): string[] {
  const children = new Map<number, Proc[]>();
  for (const p of procs) {
    const list = children.get(p.ppid);
    if (list) list.push(p); else children.set(p.ppid, [p]);
  }
  const runsClaude = (pid: number): boolean => {
    const seen = new Set<number>();
    const stack = [pid];
    while (stack.length) {
      const at = stack.pop() as number;
      if (seen.has(at)) continue;
      seen.add(at);
      for (const child of children.get(at) ?? []) {
        if (path.basename(child.comm) === 'claude') return true;
        stack.push(child.pid);
      }
    }
    return false;
  };
  const live = new Set(panes.filter((p) => runsClaude(p.pid)).map((p) => p.session));
  return workspaceIds.filter((id) => live.has(sessionName(id)));
}

/** `ps`'s process table: pid, parent and executable name. */
export function parsePs(text: string): Proc[] {
  const out: Proc[] = [];
  for (const line of text.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(.+?)\s*$/.exec(line);
    if (m) out.push({ pid: Number(m[1]), ppid: Number(m[2]), comm: m[3] });
  }
  return out;
}

function processTable(): Promise<Proc[]> {
  return new Promise((resolve) => {
    execFile('ps', ['-A', '-o', 'pid=,ppid=,comm='], { timeout: 5000, maxBuffer: 8 * 1024 * 1024 },
      (err, stdout) => resolve(err ? [] : parsePs(String(stdout))));
  });
}

/** Start the sidecar of every project with a live Claude session that has
 *  none. One at a time, so a dozen do not start in the same second. */
export async function startSidecarsForLiveSessions(getWindow: () => BrowserWindow | null): Promise<string[]> {
  const window = getWindow();
  if (!window || window.isDestroyed()) return [];
  const [panes, procs] = await Promise.all([listTmuxPanes(), processTable()]);
  if (!panes.length) return [];
  const workspaces = getAllWorkspaces();
  const ids = workspacesWithLiveClaude(panes, procs, workspaces.map((w) => w.id))
    .filter((id) => !hasLiveSidecar(id));
  for (const id of ids) {
    const workspace = workspaces.find((w) => w.id === id);
    if (workspace) await startSidecarInBackground(workspace, window).catch(() => { /* logged by the sidecar */ });
  }
  return ids;
}

export function startLiveSessionSidecars(getWindow: () => BrowserWindow | null): void {
  const run = () => { void startSidecarsForLiveSessions(getWindow); };
  setTimeout(run, FIRST_MS);
  setInterval(run, EVERY_MS).unref();
}

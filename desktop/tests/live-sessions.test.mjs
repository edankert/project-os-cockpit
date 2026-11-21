// A project with a live Claude session gets its sidecar without being opened,
// and opening it later reuses that sidecar (FEAT-0171, TASK-0755).
//
// The first tests run the built live-sessions.js selection on process tables
// shaped like real ones. The last runs the built sidecar.js with stand-ins for
// Electron and the other main modules, and a REAL spawn of the Python sidecar
// (COCKPIT_DESKTOP_PYTHON, set by tests/test_desktop_node_suite.py), as
// shell-secret.test.mjs does.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as childProcess from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as http from 'node:http';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const built = path.join(here, '..', 'dist', 'ipc', 'sidecar.js');
const requireFromDesktop = createRequire(path.join(here, '..', 'package.json'));

function workspaceDir() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'live-session-'));
  fs.mkdirSync(path.join(root, 'docs'));
  fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# Hi\n');
  fs.writeFileSync(path.join(root, 'SNAPSHOT.yaml'), 'version: 1\n');
  return root;
}

function load(workspace, { others = [], focus = { subscribeAgentFocus() {}, unsubscribeAgentFocus() {} } } = {}) {
  const spawned = [];
  const opened = [];
  const events = [];
  const handlers = {};
  const byId = new Map([workspace, ...others].map((w) => [w.id, w]));
  const window = { id: 1, isDestroyed: () => false, webContents: { send: (_ch, ev) => events.push(ev) } };
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(built, 'utf-8'), {
    module, exports: module.exports, console, process, setTimeout, clearTimeout, Buffer, URL,
    __dirname: path.dirname(built),
    require: (name) => {
      if (name === 'electron') return {
        app: { isPackaged: false, getPath: () => os.tmpdir(), getAppPath: () => path.join(here, '..') },
        BrowserWindow: { fromId: () => window },
        ipcMain: { handle: (channel, fn) => { handlers[channel] = fn; } },
      };
      if (name === 'node:child_process') return {
        ...childProcess,
        spawn: (cmd, args, options) => {
          const child = childProcess.spawn(cmd, args, options);
          spawned.push({ cmd, args, options, child });
          return child;
        },
      };
      if (name === 'node:crypto') return crypto;
      if (name === 'node:fs') return fs;
      if (name === 'node:http') return http;
      if (name === 'node:path') return path;
      if (name === 'portfinder') return requireFromDesktop('portfinder');
      if (name === './workspaces') return { getWorkspace: (id) => byId.get(id) ?? workspace, markOpened: async (id) => { opened.push(id); } };
      if (name === './agent-focus') return focus;
      if (name === './agent-instrument') return { setSidecarUrl() {}, mainModelEnv: () => ({}) };
      if (name === './needs-elsewhere') return { refreshNeedsElsewhere() {} };
      if (name === './approvals') return { watchApprovals() {}, unwatchApprovals() {} };
      throw new Error(`unexpected import ${name}`);
    },
  }, { filename: built });
  module.exports.registerSidecarIpc({ getActiveWindow: () => window });
  return {
    ...module.exports, spawned, events, opened, window,
    open: (id = workspace.id) => handlers['workspaces:open'](null, id),
  };
}

async function until(predicate, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = predicate();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('timed out');
}


const sessions = path.join(here, '..', 'dist', 'ipc', 'live-sessions.js');
function selection() {
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(sessions, 'utf-8'), {
    module, exports: module.exports,
    require: (name) => {
      if (name === 'electron') return {};
      if (name === 'node:child_process') return childProcess;
      if (name === 'node:path') return path;
      if (name === './sidecar') return { hasLiveSidecar: () => false, startSidecarInBackground: async () => {} };
      if (name === './terminal') return { listTmuxPanes: async () => [], tmuxSessionName: (id) => `cockpit-${id}` };
      if (name === './workspaces') return { getAllWorkspaces: () => [] };
      throw new Error(`unexpected import ${name}`);
    },
  });
  return module.exports;
}
const plain = (v) => JSON.parse(JSON.stringify(v));

// The shape measured on 2026-10-29: a pane's shell is `-zsh`, Claude is its
// child, whatever tmux shows as its title. `ps -o command=` prints the whole
// command line, so a row's third column may hold spaces.
const PANES = [
  { session: 'cockpit-sudoku', pid: 100 },
  { session: 'cockpit-trainer', pid: 200 },
  { session: 'cockpit-cockpit', pid: 300 },
  { session: 'cockpit-deck', pid: 400 },
];
const PS = `
  100     1 -zsh
  101   100 claude
  200     1 -zsh
  201   200 /usr/local/bin/node
  202   201 /Users/e/.local/bin/claude
  300     1 -zsh
  301   300 codex
  400     1 -zsh
  999     1 claude
`;

test('a workspace whose pane runs claude, at any depth, is chosen; codex and a bare shell are not', () => {
  const s = selection();
  const procs = s.parsePs(PS);
  assert.deepEqual(plain(procs[1]), { pid: 101, ppid: 100, command: 'claude' });
  const ids = s.workspacesWithLiveClaude(PANES, procs, ['sudoku', 'trainer', 'cockpit', 'deck', 'notes'], (id) => `cockpit-${id}`);
  assert.deepEqual(plain(ids), ['sudoku', 'trainer']);
});

test('a claude outside every pane chooses nothing, and no panes choose nothing', () => {
  const s = selection();
  const procs = s.parsePs('  999     1 claude\n  400     1 -zsh\n');
  assert.deepEqual(plain(s.workspacesWithLiveClaude(PANES, procs, ['deck'], (id) => `cockpit-${id}`)), []);
  assert.deepEqual(plain(s.workspacesWithLiveClaude([], s.parsePs(PS), ['sudoku'], (id) => `cockpit-${id}`)), []);
});

// The other shapes Claude Code takes in `ps` on this Mac (TASK-0786): the
// version the launcher runs, and an npm install run by node.
test('Claude shown by its version path or run by node is found; Codex, the desktop app and a bare node are not', () => {
  const s = selection();
  for (const command of [
    'claude',
    '/Users/e/.local/bin/claude --resume abc',
    '/Users/Edwin/.local/share/claude/versions/2.1.312',
    '/Users/Edwin/.local/share/claude/versions/2.1.312 --resume /Users/x',
    'node /usr/local/lib/node_modules/@anthropic-ai/claude-code/cli.js',
    '/opt/homebrew/bin/node /opt/homebrew/lib/node_modules/@anthropic-ai/claude-code/cli.js --continue',
    '/usr/local/bin/node /usr/local/bin/claude',
  ]) assert.equal(s.isClaudeCommand(command), true, command);
  for (const command of [
    'codex',
    '/usr/local/bin/node',
    'node /Users/e/app/server.js',
    '/Applications/Claude.app/Contents/MacOS/Claude',
    'vim /Users/e/claude/notes.md',
    '-zsh',
  ]) assert.equal(s.isClaudeCommand(command), false, command);

  const panes = [{ session: 'cockpit-a', pid: 10 }, { session: 'cockpit-b', pid: 20 }, { session: 'cockpit-c', pid: 30 }];
  const procs = s.parsePs([
    '   10     1 -zsh',
    '   11    10 /Users/Edwin/.local/share/claude/versions/2.1.312 --resume /Users/x',
    '   20     1 -zsh',
    '   21    20 node /usr/local/lib/node_modules/@anthropic-ai/claude-code/cli.js',
    '   30     1 -zsh',
    '   31    30 node /Users/e/app/server.js',
  ].join('\n'));
  assert.equal(procs[1].command, '/Users/Edwin/.local/share/claude/versions/2.1.312 --resume /Users/x');
  assert.deepEqual(plain(s.workspacesWithLiveClaude(panes, procs, ['a', 'b', 'c'], (id) => `cockpit-${id}`)), ['a', 'b']);
});

// What matters is that opening reuses the live sidecar: one child alive, the
// same address. The number of spawns is not asserted, because TASK-0784's
// retry may start a second child when another sidecar takes the first port.
test('a sidecar started for a live session does not open the project, and opening it reuses it', { timeout: 30000 }, async () => {
  const workspace = { id: 'ws-live', root: workspaceDir(), name: 'x', projectId: 'x', lastOpened: null, pinned: false };
  const s = load(workspace);
  const alive = () => s.spawned.filter((x) => x.child.exitCode === null && x.child.signalCode === null).length;
  try {
    await s.startSidecarInBackground(workspace, s.window);
    assert.ok(s.hasLiveSidecar(workspace.id));
    const url = s.sidecarUrlFor(workspace.id);
    const spawns = s.spawned.length;
    await until(() => alive() === 1);
    assert.deepEqual(s.opened, [], 'starting it in the background does not mark the project opened');
    const ready = s.events.find((e) => e.kind === 'ready');
    assert.ok(ready, 'the window still hears it is ready, so the card can use it');
    assert.equal(ready.payload.url, url);

    await s.startSidecarInBackground(workspace, s.window);
    assert.equal(s.spawned.length, spawns, 'a second background start starts nothing');
    assert.equal(s.sidecarUrlFor(workspace.id), url);

    await s.open();
    await until(() => s.opened.length === 1);
    assert.equal(s.spawned.length, spawns, 'opening the project starts nothing');
    assert.equal(alive(), 1, 'one sidecar is alive');
    assert.equal(s.sidecarUrlFor(workspace.id), url, 'opening the project reuses the sidecar on the same port');
    const last = s.events.filter((e) => e.kind === 'ready').pop();
    assert.equal(last.payload.url, url, 'the window is told the same address');
    assert.deepEqual(s.opened, [workspace.id]);
  } finally {
    s.shutdownAllSidecars();
  }
});

// The window has one focus subscription, and subscribing it to a sidecar
// drops the one it had (agent-focus.ts). A background start that subscribed
// moved it off the project on screen: after a restart `cockpit focus` in that
// project did nothing, and another project's moved the window (TASK-0802).
test('a sidecar started in the background leaves the open project\'s focus subscription alone', { timeout: 30000 }, async () => {
  const a = { id: 'ws-open', root: workspaceDir(), name: 'a', projectId: 'a', lastOpened: null, pinned: false };
  const b = { id: 'ws-live', root: workspaceDir(), name: 'b', projectId: 'b', lastOpened: null, pinned: false };
  let subscribed = null;
  const focus = {
    subscribeAgentFocus: (_window, url, workspaceId) => { subscribed = { url, workspaceId }; },
    unsubscribeAgentFocus: () => { subscribed = null; },
  };
  const s = load(a, { others: [b], focus });
  try {
    await s.open(a.id);
    await until(() => s.hasLiveSidecar(a.id) && subscribed);
    assert.equal(subscribed.workspaceId, a.id, 'opening A subscribes the window to A');

    await s.startSidecarInBackground(b, s.window);
    assert.ok(s.hasLiveSidecar(b.id));
    assert.deepEqual({ ...subscribed }, { url: s.sidecarUrlFor(a.id), workspaceId: a.id },
      'the window still follows A, the project on screen');

    await s.open(b.id);
    assert.deepEqual({ ...subscribed }, { url: s.sidecarUrlFor(b.id), workspaceId: b.id },
      'opening B moves the window to B');
  } finally {
    s.shutdownAllSidecars();
  }
});

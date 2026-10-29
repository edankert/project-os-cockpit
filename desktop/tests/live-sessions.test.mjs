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

function load(workspace) {
  const spawned = [];
  const opened = [];
  const events = [];
  const handlers = {};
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
      if (name === './workspaces') return { getWorkspace: () => workspace, markOpened: async (id) => { opened.push(id); } };
      if (name === './agent-focus') return { subscribeAgentFocus() {}, unsubscribeAgentFocus() {} };
      if (name === './agent-instrument') return { setSidecarUrl() {} };
      if (name === './needs-elsewhere') return { refreshNeedsElsewhere() {} };
      if (name === './approvals') return { watchApprovals() {}, unwatchApprovals() {} };
      throw new Error(`unexpected import ${name}`);
    },
  }, { filename: built });
  module.exports.registerSidecarIpc({ getActiveWindow: () => window });
  return { ...module.exports, spawned, events, opened, window, open: () => handlers['workspaces:open'](null, workspace.id) };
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
// child with the executable name `claude`, whatever tmux shows as its title.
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
  assert.deepEqual(plain(procs[1]), { pid: 101, ppid: 100, comm: 'claude' });
  const ids = s.workspacesWithLiveClaude(PANES, procs, ['sudoku', 'trainer', 'cockpit', 'deck', 'notes'], (id) => `cockpit-${id}`);
  assert.deepEqual(plain(ids), ['sudoku', 'trainer']);
});

test('a claude outside every pane chooses nothing, and no panes choose nothing', () => {
  const s = selection();
  const procs = s.parsePs('  999     1 claude\n  400     1 -zsh\n');
  assert.deepEqual(plain(s.workspacesWithLiveClaude(PANES, procs, ['deck'], (id) => `cockpit-${id}`)), []);
  assert.deepEqual(plain(s.workspacesWithLiveClaude([], s.parsePs(PS), ['sudoku'], (id) => `cockpit-${id}`)), []);
});

test('a sidecar started for a live session does not open the project, and opening it reuses it', { timeout: 30000 }, async () => {
  const workspace = { id: 'ws-live', root: workspaceDir(), name: 'x', projectId: 'x', lastOpened: null, pinned: false };
  const s = load(workspace);
  try {
    await s.startSidecarInBackground(workspace, s.window);
    assert.equal(s.spawned.length, 1);
    assert.ok(s.hasLiveSidecar(workspace.id));
    assert.deepEqual(s.opened, [], 'starting it in the background does not mark the project opened');
    const ready = s.events.find((e) => e.kind === 'ready');
    assert.ok(ready, 'the window still hears it is ready, so the card can use it');

    await s.startSidecarInBackground(workspace, s.window);
    assert.equal(s.spawned.length, 1, 'a second background start does nothing');

    await s.open();
    await until(() => s.opened.length === 1);
    assert.equal(s.spawned.length, 1, 'opening the project reuses the sidecar');
    assert.deepEqual(s.opened, [workspace.id]);
  } finally {
    s.shutdownAllSidecars();
  }
});

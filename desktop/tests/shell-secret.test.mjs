// The shell makes a secret for each sidecar it spawns and hands it over on
// standard input, never in argv or the environment (FEAT-0159 / TASK-0664).
//
// Runs the built sidecar.js with stand-ins for Electron and the other main
// modules, but a REAL spawn of the real Python sidecar (COCKPIT_DESKTOP_PYTHON,
// set by tests/test_desktop_node_suite.py). So "the sidecar got the secret" is
// read from the sidecar's own answers: an answer without the header is
// refused, and the same answer with it gets past the guard.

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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shell-secret-'));
  fs.mkdirSync(path.join(root, 'docs'));
  fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# Hi\n');
  fs.writeFileSync(path.join(root, 'SNAPSHOT.yaml'), 'version: 1\n');
  return root;
}

function load(workspace, { firstPort, modelEnv = {} } = {}) {
  const spawned = [];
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
      if (name === 'portfinder') {
        const real = requireFromDesktop('portfinder');
        // TASK-0784: a test can hand the first try a port another process holds.
        let first = firstPort;
        return { ...real, getPortPromise: async (o) => {
          if (first !== undefined) { const p = first; first = undefined; return p; }
          return real.getPortPromise(o);
        } };
      }
      if (name === './workspaces') return { getWorkspace: () => workspace, markOpened: async () => {} };
      if (name === './agent-focus') return { subscribeAgentFocus() {}, unsubscribeAgentFocus() {} };
      if (name === './agent-instrument') return { setSidecarUrl() {}, mainModelEnv: () => modelEnv };
      if (name === './needs-elsewhere') return { refreshNeedsElsewhere() {} };
      if (name === './approvals') return { watchApprovals() {}, unwatchApprovals() {} };
      throw new Error(`unexpected import ${name}`);
    },
  }, { filename: built });
  module.exports.registerSidecarIpc({ getActiveWindow: () => window });
  return { ...module.exports, spawned, events, open: () => handlers['workspaces:open'](null, workspace.id) };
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

function post(url, body, secret) {
  const data = Buffer.from(JSON.stringify(body));
  const headers = { 'Content-Type': 'application/json', 'Content-Length': data.length };
  if (secret) headers['X-Cockpit-Secret'] = secret;
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'POST', headers }, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    req.end(data);
  });
}

test('a spawned sidecar gets its secret on stdin and requires it', { timeout: 30000 }, async () => {
  const workspace = { id: 'ws-secret', root: workspaceDir(), name: 'x', projectId: 'x', lastOpened: null, pinned: false };
  const s = load(workspace);
  try {
    await s.open();
    const ready = await until(() => s.events.find((e) => e.kind === 'ready' || e.kind === 'failed'));
    assert.equal(ready.kind, 'ready', JSON.stringify(ready.payload));

    const secret = s.sidecarSecretFor(workspace.id);
    assert.match(secret, /^[0-9a-f]{64}$/);

    const [{ args, options }] = s.spawned;
    assert.ok(args.includes('--secret-stdin'));
    assert.equal(options.stdio[0], 'pipe');
    assert.ok(!args.join(' ').includes(secret), 'the secret is not in argv');
    assert.ok(!Object.values(options.env).some((v) => String(v).includes(secret)), 'nor in the environment');

    const url = `${ready.payload.url}/api/cockpit/approve`;
    const answer = { approval_id: 'none', decision: 'granted', actor: 'user:edwin' };
    assert.equal((await post(url, answer)).status, 403, 'refused without the secret');
    assert.equal((await post(url, answer, 'f'.repeat(64))).status, 403, 'refused with a wrong one');
    const withIt = await post(url, answer, secret);
    assert.equal(withIt.status, 404, `past the guard, to "no such approval": ${withIt.text}`);
    assert.ok(!withIt.text.includes(secret));
  } finally {
    s.shutdownAllSidecars();
  }
});

test('the line on stdin carries the wait: no limit unless set, and clamped', () => {
  const s = load({ id: 'unused', root: os.tmpdir() });
  const read = (wait) => JSON.parse(s.shellLine('k', wait));
  // TASK-0752: absent is no limit, sent as null; it was 5000.
  assert.deepEqual(read(undefined), { secret: 'k', approval_wait_ms: null });
  assert.equal(read(1200).approval_wait_ms, 1200);
  assert.equal(read(0).approval_wait_ms, 0);
  assert.equal(read(-1).approval_wait_ms, 0);
  assert.equal(read(120000).approval_wait_ms, 30000);
  assert.equal(read('5000').approval_wait_ms, null, 'not a number: no limit');
  assert.ok(s.shellLine('k', 1).endsWith('\n'));
});

test('a sidecar given a port another sidecar holds is not fooled by its health check and starts on a new port (TASK-0784)', { timeout: 40000 }, async () => {
  // The other sidecar: it holds the port and answers /healthz as the cockpit,
  // with its own process ID, as a sidecar started a moment earlier would.
  const other = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, service: 'project-os-cockpit', pid: 1 }));
  });
  await new Promise((r) => other.listen(0, '127.0.0.1', r));
  const held = other.address().port;
  const workspace = { id: 'ws-race', root: workspaceDir(), name: 'x', projectId: 'x', lastOpened: null, pinned: false };
  const s = load(workspace, { firstPort: held });
  try {
    await s.open();
    const ready = await until(() => s.events.find((e) => e.kind === 'ready' || e.kind === 'failed'), 30000);
    assert.equal(ready.kind, 'ready', JSON.stringify(ready.payload));
    assert.notEqual(ready.payload.port, held, 'the shell took the other sidecar for its own');
    // Two, or three when another process took the second port as well (TASK-0853).
    assert.ok(s.spawned.length >= 2, 'the child that lost the port was not started again');
    assert.ok(s.spawned[0].args.includes(String(held)));
    // The sidecar it reports is the one it started: its secret is accepted.
    const answer = { approval_id: 'none', decision: 'granted', actor: 'user:edwin' };
    const withIt = await post(`${ready.payload.url}/api/cockpit/approve`, answer, s.sidecarSecretFor(workspace.id));
    assert.equal(withIt.status, 404, withIt.text);
  } finally {
    s.shutdownAllSidecars();
    other.close();
  }
});

test('a health check counts only the process the shell started (TASK-0784)', () => {
  const { healthOf } = load({ id: 'unused', root: os.tmpdir() });
  const body = (pid) => JSON.stringify({ ok: true, service: 'project-os-cockpit', pid });
  assert.equal(healthOf(200, body(42), 42), 'ours');
  assert.equal(healthOf(200, body(41), 42), 'other');
  assert.equal(healthOf(200, JSON.stringify({ ok: true, service: 'something-else', pid: 42 }), 42), 'other');
  assert.equal(healthOf(200, 'not json', 42), 'other');
  assert.equal(healthOf(200, body(42), undefined), 'other');
  assert.equal(healthOf(503, body(42), 42), 'none');
  assert.equal(healthOf(undefined, '', 42), 'none');
});

// FEAT-0187 / TASK-0837: the shell names the file it writes the chosen model
// to, and the real sidecar reads it each time it works out the strip's
// warning. The repo pins fable; the session runs Opus.
test('a spawned sidecar is told where the chosen model is written, and the strip follows that file (FEAT-0187)', { timeout: 30000 }, async () => {
  const root = workspaceDir();
  fs.mkdirSync(path.join(root, '.claude'));
  fs.writeFileSync(path.join(root, '.claude', 'settings.json'), '{"model": "fable"}\n');
  const chosen = path.join(root, 'main-model');
  fs.writeFileSync(chosen, 'opus\n');
  const workspace = { id: 'ws-model', root, name: 'x', projectId: 'x', lastOpened: null, pinned: false };
  const s = load(workspace, { modelEnv: { COCKPIT_MAIN_MODEL_FILE: chosen } });
  try {
    await s.open();
    const ready = await until(() => s.events.find((e) => e.kind === 'ready' || e.kind === 'failed'));
    assert.equal(ready.kind, 'ready', JSON.stringify(ready.payload));
    assert.equal(s.spawned[0].options.env.COCKPIT_MAIN_MODEL_FILE, chosen);
    for (const event of [
      { hook_event_name: 'SessionStart', session_id: 's-1', agent: 'claude' },
      { hook_event_name: 'Statusline', session_id: 's-1', agent: 'claude', model: { id: 'claude-opus-5-5' } },
    ]) {
      assert.equal((await post(`${ready.payload.url}/api/agent-hook`, event)).status, 200);
    }
    const warning = async () => {
      const res = await fetch(`${ready.payload.url}/api/cockpit/state`);
      return (await res.json()).session.model_warning;
    };
    assert.equal(await warning(), null, 'Opus was chosen and the session runs Opus');
    fs.writeFileSync(chosen, '');
    assert.equal((await warning())?.text, 'runs claude-opus-5-5; this repo pins fable', 'nothing chosen: the warning is back');
  } finally {
    s.shutdownAllSidecars();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

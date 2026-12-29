// A turn that ends while a helper works does not call you (TASK-0850, TST-0129).
//
// What the sidecar serves is in `tests/test_helper_running.py`. Here is what
// the shell and the window make of it: the notification, the dot and the
// words, and the prompt queue, which still reads the real state.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist');
const read = (...p) => fs.readFileSync(path.join(dist, ...p), 'utf-8');

const iso = (msAgo = 0) => new Date(Date.now() - msAgo).toISOString();
const quiet = (over = {}) => ({ state: 'waiting', ts: iso(), agent: 'claude', session_id: 's1', helper_running: true, attention: [], ...over });
const waiting = (over = {}) => ({
  state: 'waiting', ts: iso(), agent: 'claude', session_id: 's1',
  attention: [{ state: 'waiting', ts: iso(), session_id: 's1' }], ...over,
});

function load(file, requires, extra = {}) {
  const module = { exports: {} };
  vm.runInNewContext(read('ipc', file), {
    module, exports: module.exports, console, process: { env: {} }, ...extra,
    require: (name) => {
      if (name in requires) return requires[name];
      throw new Error(`unexpected import ${name}`);
    },
  }, { filename: file });
  return module.exports;
}

let shownState;
before(() => { shownState = load('shown-agent-state.js', {}); });

/** The real poller over one project whose state file the test writes. */
function poller() {
  let file = '';
  let tick = null;
  const seen = { notes: [], sent: [], queue: [] };
  const windowStub = { isDestroyed: () => false, isFocused: () => false, webContents: { send: (_c, m) => seen.sent.push(m.payload) } };
  class Notification {
    static isSupported() { return true; }
    constructor(o) { this.o = o; }
    on() {}
    show() { seen.notes.push(this.o.body); }
  }
  const api = load('agent-state-poller.js', {
    electron: { BrowserWindow: {}, Notification },
    'node:fs/promises': { readFile: async () => file },
    'node:path': path,
    './dispatch-queue': { onAgentStateChanged: (_id, state) => seen.queue.push(state) },
    './shown-agent-state': shownState,
  }, { setInterval: (f) => { tick = f; return 1; }, clearInterval: () => {} });
  const settle = () => new Promise((r) => setTimeout(r, 5));
  return {
    seen, api,
    async start(payload) {
      file = JSON.stringify(payload);
      api.startAgentStatePoller({ getWorkspaces: () => [{ id: 'ws', name: 'ws', root: '/tmp/ws' }], getWindow: () => windowStub, getActiveWorkspaceId: () => null });
      await settle();
    },
    async write(payload) { file = JSON.stringify(payload); tick(); await settle(); },
  };
}

test('no notification when a turn ends while a helper runs, one when the last is done and the turn has ended', async () => {
  const p = poller();
  await p.start({ state: 'busy', ts: iso() });
  await p.write(quiet());
  assert.equal(p.seen.notes.length, 0, 'it notified while a helper worked');
  assert.equal(p.api.getLastAgentStates().get('ws'), 'busy');
  assert.equal(p.api.getLastAgentPayloads().get('ws').state, 'busy');
  // The window is sent what the sidecar says, and shows it its own way.
  assert.equal(p.seen.sent.at(-1).state, 'waiting');
  // The helper is done, main wakes, and its turn ends.
  await p.write({ state: 'busy', ts: iso() });
  await p.write(waiting());
  assert.equal(p.seen.notes.length, 1);
});

test('a turn that ends again with no helper, straight from the quiet state, notifies once', async () => {
  const p = poller();
  await p.start({ state: 'busy', ts: iso() });
  await p.write(quiet());
  await p.write(waiting());
  await p.write(waiting({ message: 'done' }));
  assert.equal(p.seen.notes.length, 1);
});

test('a permission prompt or a question calls you while a helper runs', async () => {
  const p = poller();
  await p.start({ state: 'busy', ts: iso() });
  await p.write(quiet());
  await p.write({ state: 'needs-input', ts: iso() });
  assert.equal(p.seen.notes.length, 1);
});

test('the prompt queue still reads waiting, so it delivers while a helper works', async () => {
  const p = poller();
  await p.start({ state: 'busy', ts: iso() });
  await p.write(quiet());
  assert.equal(p.seen.queue.at(-1), 'waiting');
});

test('a helper unheard of for ten minutes stops counting: you are called, and the project is listed', async () => {
  const p = poller();
  await p.start({ state: 'busy', ts: iso() });
  await p.write(quiet({ ts: iso(9 * 60_000) }));
  assert.equal(p.seen.notes.length, 0);
  const row = { state: 'waiting', ts: iso(11 * 60_000), session_id: 's1', helper_running: true };
  await p.write(quiet({ ts: row.ts, hook_sessions: { s1: row } }));
  assert.equal(p.seen.notes.length, 1);
  const sent = p.seen.sent.at(-1);
  assert.equal(sent.helper_running, false);
  assert.deepEqual(Array.from(sent.attention, (r) => [r.session_id, r.state]), [['s1', 'waiting']]);
});

function windowContext() {
  const ctx = vm.createContext({});
  vm.runInContext(`${read('renderer', 'cache-temperature.js')}\nglobalThis.__w = { shownAgentState, attentionIds, railKey };`, ctx);
  return ctx.__w;
}

test('the window shows it at work: the dot, the list and the NEEDS YOU test', () => {
  const w = windowContext();
  const shown = w.shownAgentState(quiet({ message: 'turn finished' }));
  assert.deepEqual([shown.state, shown.message], ['busy', undefined]);
  assert.equal(w.railKey(shown, Date.now()), 'busy');
  assert.deepEqual(Array.from(w.attentionIds([['ws', shown]], Date.now())), []);
  assert.deepEqual(Array.from(w.attentionIds([['ws', w.shownAgentState(waiting())]], Date.now())), ['ws']);
});

test('the window and the shell read the flag the same way', () => {
  const w = windowContext();
  for (const p of [quiet(), quiet({ state: 'busy' }), quiet({ state: 'needs-input' }), quiet({ helper_running: false }),
    quiet({ decayed_from: 'busy' }), quiet({ message: 'm' }), waiting()]) {
    assert.deepEqual(JSON.parse(JSON.stringify(w.shownAgentState(p))), JSON.parse(JSON.stringify(shownState.shownAgentState(p))));
  }
});

test('both ways a state reaches the window are shown, and the queue is poked with the real state', () => {
  const renderer = read('renderer', 'renderer.js');
  const poll = renderer.slice(renderer.indexOf('workspaces.onAgentState('), renderer.indexOf('workspaces.onAgentState(') + 1500);
  assert.match(poll, /const shown = ev\.payload \? shownAgentState\(ev\.payload\) : null;/);
  assert.match(poll, /agentStates\.set\(ev\.workspaceId, shown\)/);
  assert.match(poll, /dispatch\.poke\(activeId, ev\.payload\.state\)/);
  assert.match(renderer, /agentStates\.set\(activeId, shownAgentState\(payload\)\)/);
  assert.match(renderer, /dispatch\.poke\(activeId, payload\.state\)/);
});

test('the fleet screen says working, not waiting', async () => {
  const fleet = async (session) => load('agents-fleet.js', {
    electron: { ipcMain: { handle() {} } },
    'node:fs': fs,
    'node:path': path,
    './workspaces': { getAllWorkspaces: () => [] },
    './agent-state-poller': { getLastAgentPayloads: () => new Map([['ws', shownState.shownAgentState(quiet())]]) },
    './sidecar': { sidecarUrlFor: () => 'http://127.0.0.1:9', sidecarSecretFor: () => null },
    './dispatch-queue': { queueDepthFor: () => 0 },
    './codex-usage': { getCodexUsage: () => null },
  }, {
    setTimeout, clearTimeout, AbortController,
    fetch: async () => ({ ok: true, json: async () => ({ activity: { state: 'waiting' }, session }) }),
  }).buildRow({ id: 'ws', name: 'ws', root: '/tmp/ws' });
  assert.equal((await fleet({ session_id: 's1', helper_running: true })).state, 'busy');
  assert.equal((await fleet({ session_id: 's1' })).state, 'waiting');
});

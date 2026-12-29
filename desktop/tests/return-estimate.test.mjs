// When you are needed again, on main's worker card and on the project card
// (FEAT-0189 / TASK-0848).
//
// Runs the built worker-cards.js, project-health.js and the renderer's card
// functions the way the window loads them. Each test fails when one promise
// breaks: a row of the table in FEAT-0189, "When a time shows"; the words and
// the hover; both cards reading one function; the redraws; and a changed time
// moving no project and bringing back no dismissed card.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

// Local times, so the words do not depend on the machine's zone.
const at = (h, m) => new Date(2026, 11, 29, h, m).toISOString();
const NOW = Date.parse(at(14, 0));
const estimate = (over = {}) => ({
  back: at(14, 40), earliest: at(14, 25), latest: at(15, 10), updated: at(13, 55),
  may_need: 'A permission for the push.', finished: null, item: 'TASK-0848', ...over,
});
const session = (over = {}) => ({
  session_id: 's1', live: true, agent: 'claude', state: 'busy', agents: [], agents_done: [], estimate: estimate(), ...over,
});

let wk;
let renderer;
let sources;
before(async () => {
  const read = (f) => fs.readFile(path.join(dist, f), 'utf-8');   // fail loudly rather than skip
  sources = `${await read('worker-cards.js')}\n${await read('project-health.js')}\n`;
  renderer = await read('renderer.js');
  const ctx = vm.createContext({});
  vm.runInContext(`${sources}globalThis.__wk = { workerCards, projectHealth, projectHealthKey, projectChangeKey, projectBackKey };`, ctx);
  wk = ctx.__wk;
});

const main = (s, held = [], now = NOW) => wk.workerCards(s, held, null, now)[0];
const row = (s, over = {}) => ({ facts: { live: true, sessionKnown: true, sidecarStale: false, session: s, ci: null, tests: null, ...over } });
/** Both cards' answer for one session: main's card and the project card. */
const both = (s, held = [], now = NOW) => [main(s, held, now)?.back ?? null, wk.projectHealth(row(s), held, now).back];
const words = (s, held, now) => both(s, held, now).map((b) => b?.brief ?? null);
const HIDDEN = [null, null];
const SHOWN = ['back ~14:40', 'back ~14:40'];

test('working: the time, its range, and on hover what may need you and when it was revised', () => {
  const card = main(session());
  assert.equal(card.back.line, 'Back ~14:40 (14:25–15:10)');
  assert.equal(card.back.title, 'May need you sooner: A permission for the push.\nLast revised 13:55.');
  assert.equal(main(session({ estimate: estimate({ may_need: null }) })).back.title, 'Last revised 13:55.');
  assert.deepEqual(words(session()), SHOWN);
});

test('the turn is over, waiting or idle, and the estimate is open: the time, as helpers still work', () => {
  assert.deepEqual(words(session({ state: 'waiting' })), SHOWN);
  assert.deepEqual(words(session({ state: 'idle' })), SHOWN);
});

test('the turn is over and the estimate is open: neither card says it waits for you', () => {
  for (const state of ['waiting', 'idle']) {
    const s = session({ state });
    assert.equal(main(s).doing, 'Working in the background', state);
    assert.equal(wk.projectHealth(row(s), [], NOW).workers.find((w) => w.main)?.brief, 'working in the background', state);
    // Without an open estimate the card says what it said before.
    for (const none of [null, estimate({ finished: at(13, 59) })]) {
      assert.notEqual(main(session({ state, estimate: none })).doing, 'Working in the background', state);
    }
  }
  assert.notEqual(main(session()).doing, 'Working in the background', 'a turn still running');
});

test('waiting for a permission or an answer: nothing', () => {
  assert.deepEqual(words(session({ state: 'needs-input' })), HIDDEN);
  assert.deepEqual(words(session(), [{ session_id: 's1', tool: 'Bash' }]), HIDDEN, 'main\'s prompt is held');
  const helped = session({ agents: [{ id: 'a1', type: 'planner', description: 'x', started: at(13, 0) }] });
  assert.deepEqual(words(helped, [{ session_id: 's1', agent_id: 'a1', tool: 'Bash' }]), HIDDEN, 'an agent\'s prompt is held');
  assert.deepEqual(words(session(), [{ session_id: 'another', tool: 'Bash' }]), SHOWN);
});

test('not live, or no estimate, or a finished one: nothing', () => {
  assert.deepEqual(words(session({ live: false })), HIDDEN);
  assert.deepEqual(words(session({ estimate: null })), HIDDEN);
  assert.deepEqual(words(session({ estimate: undefined })), HIDDEN);
  assert.deepEqual(words(session({ estimate: estimate({ back: 'soon' }) })), HIDDEN);
  for (const state of ['busy', 'waiting', 'idle']) {
    assert.deepEqual(words(session({ state, estimate: estimate({ finished: at(13, 59) }) })), HIDDEN, state);
  }
  // Past the latest time, a finished estimate still says nothing.
  assert.deepEqual(words(session({ estimate: estimate({ finished: at(13, 59) }) }), [], Date.parse(at(16, 0))), HIDDEN);
});

test('past the latest time: later than expected, by the clock alone', () => {
  const s = session();
  assert.deepEqual(words(s, [], Date.parse(at(15, 10))), SHOWN);
  const late = Date.parse(at(15, 10)) + 1000;
  assert.deepEqual(words(s, [], late), ['later than expected', 'later than expected']);
  assert.equal(main(s, [], late).back.line, 'Later than expected, was ~14:40');
  assert.match(main(s, [], late).back.title, /^Expected between 14:25 and 15:10\./);
});

test('only main\'s card carries it, and a session kept from the last reading shows none', () => {
  const s = session({ agents: [{ id: 'a1', type: 'planner', description: 'x', started: at(13, 0) }] });
  assert.equal(wk.workerCards(s, [], null, NOW)[1].back, null);
  assert.equal(wk.projectHealth(row(s, { live: false, readAt: NOW }), [], NOW).back, null);
});

test('a new or revised time moves no project and brings back no dismissed card', () => {
  const rows = [session({ estimate: null }), session(), session({ estimate: estimate({ back: at(16, 0), latest: at(16, 30) }) })].map((s) => row(s));
  const healths = rows.map((r) => wk.projectHealth(r, [], NOW));
  assert.equal(new Set(healths.map((h) => wk.projectBackKey(h))).size, 3, 'the three rows do not differ, so nothing is shown here');
  assert.equal(new Set(healths.map((h) => wk.projectHealthKey(h))).size, 1, 'a time is in what brings a card back');
  assert.equal(new Set(rows.map((r) => JSON.stringify(wk.projectChangeKey(r, 'busy')))).size, 1, 'a time is in what orders the projects');
});

class FakeEl {
  constructor(tag) {
    this.tag = tag; this.children = []; this.className = ''; this.title = ''; this.textContent = '';
    this.dataset = {}; this.hidden = false;
    this.classList = { add: (...cs) => { this.className = [this.className, ...cs].join(' '); } };
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  setAttribute() {}
  addEventListener() {}
  find(cls) { return this.children.flatMap((c) => [...(c.className.split(/\s+/).includes(cls) ? [c] : []), ...c.find(cls)]); }
}

/** A built top-level function of the renderer. */
const fn = (name) => {
  const start = renderer.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} is not in renderer.js`);
  return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
};

/** The window's card functions over two projects, ws1 open. */
function windowContext() {
  const ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    isAlertAcked: () => false, cacheTemperature: () => 'warm', cardWarm: () => true,
    painted: [],
  });
  vm.runInContext(`${sources}
    var activeId = "ws1"; var stripSession = null; var stripActivity = null; var stripSessionWs = null;
    var workspaces = [{ id: "ws1" }, { id: "ws2" }];
    var agentStates = new Map(); var fleetHealth = new Map(); var approvalsByWs = new Map();
    var estimatesDrawn = ''; var clock = ${NOW}; Date.now = () => clock;
    function paintAttention() { painted.push(clock); }
    function attentionEntries() { return []; }
    ${['sessionForCards', 'cardRow', 'cardHealth', 'cardPart', 'buildAttentionRow', 'tickEstimates'].map(fn).join('\n')}
    globalThis.__t = { buildAttentionRow, tickEstimates };`, ctx);
  return ctx;
}
const entry = (ws) => ({ workspaceId: ws, name: ws, kind: 'project', message: '', ts: '' });

test('the project card says it on main\'s own line, open or not, with the hover', () => {
  const ctx = windowContext();
  ctx.fleetHealth.set('ws1', row(session({ estimate: null })));
  ctx.fleetHealth.set('ws2', row(session()));
  // The open project's card reads the window's own reading of the session.
  vm.runInContext(`stripSession = ${JSON.stringify(session())}; stripSessionWs = "ws1";`, ctx);
  for (const ws of ['ws1', 'ws2']) {
    const card = ctx.__t.buildAttentionRow(entry(ws));
    const [line] = card.find('ws-card-worker');
    const [back] = line.find('ws-card-back');
    assert.equal(back?.textContent, 'back ~14:40', ws);
    assert.match(back.title, /A permission for the push/);
  }
  // With a helper at work the time stays on main's line alone.
  ctx.fleetHealth.set('ws2', row(session({ agents: [{ id: 'a1', type: 'planner', description: 'x', started: at(13, 0) }] })));
  const helped = ctx.__t.buildAttentionRow(entry('ws2'));
  assert.deepEqual(helped.find('ws-card-worker').map((l) => l.find('ws-card-back').length), [1, 0]);
  vm.runInContext('stripSession.estimate = null;', ctx);
  assert.equal(ctx.__t.buildAttentionRow(entry('ws1')).find('ws-card-back').length, 0);
});

test('the clock passing the latest time redraws the cards, and only when something changed', () => {
  const ctx = windowContext();
  ctx.fleetHealth.set('ws2', row(session()));
  ctx.__t.tickEstimates();
  ctx.__t.tickEstimates();
  assert.equal(ctx.painted.length, 1, 'a tick with nothing new repainted');
  vm.runInContext(`clock = ${Date.parse(at(15, 11))};`, ctx);
  ctx.__t.tickEstimates();
  assert.equal(ctx.painted.length, 2, 'the card still says "back" after the latest time');
  assert.match(renderer, /window\.setInterval\(tickEstimates, 30_000\)/);
});

test('a changed time redraws the open card and the worker card, and a changed file is read again', () => {
  const draw = fn('drawWorkerCards');
  assert.match(draw, /const key = .*projectBackKey\(h\)/, 'the open card\'s key leaves the time out');
  const card = fn('buildWorkerCard');
  assert.match(card, /back\.textContent = card\.back\?\.line \?\? '';\s*back\.title = card\.back\?\.title \?\? '';\s*back\.hidden = !card\.back;/);
  assert.match(card, /el\.append\(head, doing, back,/);
  assert.match(renderer, /addEventListener\('cockpit:estimate', \(\) => \{\s*scheduleAgentSnapshotRefresh\(\);/);
});

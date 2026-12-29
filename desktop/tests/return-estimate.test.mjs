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
const SHOWN = ['~40 min', '~40 min'];

test('working: the time, its range, and on hover what may need you and when it was revised', () => {
  const card = main(session());
  const line = 'Needs you in ~40 min · 14:40 (14:25–15:10)';
  assert.equal(card.back.line, line);
  // The project card's hover says the same in full.
  assert.equal(card.back.title, `${line}\nMay need you sooner: A permission for the push.\nLast revised 13:55.`);
  assert.equal(main(session({ estimate: estimate({ may_need: null }) })).back.title, `${line}\nLast revised 13:55.`);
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

// ---- the words, row by row (TASK-0851) -----------------------------------

const clockAt = (h, m, ms = 0) => Date.parse(at(h, m)) + ms;
/** Main's line and the project card's few words at a time of day. */
const said = (s, now) => [main(s, [], now)?.back?.line ?? null, wk.projectHealth(row(s), [], now).back?.brief ?? null];

test('on track: the time left, the clock time and the range', () => {
  assert.deepEqual(said(session(), clockAt(14, 15)), ['Needs you in ~25 min · 14:40 (14:25–15:10)', '~25 min']);
});

test('past the expected time and still in the range: any moment, by the latest time', () => {
  for (const now of [clockAt(14, 40), clockAt(15, 10)]) {
    assert.deepEqual(said(session(), now), ['Any moment, by 15:10', 'any moment']);
  }
});

test('past the range: how far over the expected time, which the words name', () => {
  assert.deepEqual(said(session(), clockAt(15, 10, 1000)), ['30 min over, was 14:40', '30 min over']);
  assert.match(main(session(), [], clockAt(15, 11)).back.title, /Expected between 14:25 and 15:10\./);
  const narrow = session({ estimate: estimate({ latest: at(14, 45) }) });
  assert.deepEqual(said(narrow, clockAt(14, 52)), ['12 min over, was 14:40', '12 min over']);
  // Minutes are exact here, and an hour or more reads in hours.
  assert.equal(said(session(), clockAt(16, 0))[1], '1 h 20 min over');
});

test('a time that moved 5 minutes or more since the first one: main says which way', () => {
  const from = (first) => said(session({ estimate: estimate({ first }) }), NOW);
  assert.deepEqual(from(at(14, 25)), ['Needs you in ~40 min · 14:40 (14:25–15:10) · moved 15 min later', '~40 min']);
  assert.equal(from(at(14, 55))[0], 'Needs you in ~40 min · 14:40 (14:25–15:10) · moved 15 min sooner');
  assert.equal(from(at(14, 35))[0], 'Needs you in ~40 min · 14:40 (14:25–15:10) · moved 5 min later');
  for (const first of [at(14, 36), at(14, 40), null, undefined, 'soon']) {
    assert.equal(from(first)[0], 'Needs you in ~40 min · 14:40 (14:25–15:10)', String(first));
  }
  assert.match(said(session({ estimate: estimate({ first: at(14, 25) }) }), clockAt(14, 45))[0], /· moved 15 min later$/);
});

test('rounding: to 5 minutes above 10, to the minute below, hours from 60', () => {
  const left = (ms) => wk.projectHealth(row(session()), [], clockAt(14, 40) - ms).back.brief;
  const min = 60_000;
  assert.deepEqual([23, 22, 13, 12, 11, 10, 9].map((m) => left(m * min)), ['~25 min', '~20 min', '~15 min', '~10 min', '~10 min', '~10 min', '~9 min']);
  assert.equal(left(6.6 * min), '~7 min');
  assert.equal(left(1000), '~1 min');
  assert.deepEqual([58, 62, 79, 120].map((m) => left(m * min)), ['~1 h', '~1 h', '~1 h 20 min', '~2 h']);
});

test('a time on another day names the day', () => {
  const night = (h, m) => new Date(2026, 11, 30, h, m).toISOString();
  const s = session({ estimate: estimate({ back: night(2, 10), earliest: at(23, 50), latest: night(2, 40), updated: at(13, 55) }) });
  assert.equal(main(s).back.line, 'Needs you in ~12 h 10 min · Wed 02:10 (23:50–Wed 02:40)');
  // The next day, yesterday's time is the one that names its day.
  assert.match(main(s, [], Date.parse(night(3, 0))).back.title, /Expected between Tue 23:50 and 02:40\./);
});

test('at work for 5 minutes or more with no open estimate: how long, with no time', () => {
  const at13 = (over) => session({ estimate: null, prompt_started: at(13, 48), ...over });
  const twelve = ['Working for 12 min, no time given', 'for 12 min'];
  assert.deepEqual(said(at13(), NOW), twelve);
  assert.deepEqual(said(at13({ state: 'waiting', helper_running: true }), NOW), twelve);
  assert.deepEqual(said(at13({ agent: 'codex' }), NOW), twelve);
  // A finished estimate from an earlier turn, and one out of order, are no estimate.
  assert.deepEqual(said(at13({ estimate: estimate({ finished: at(13, 0) }) }), NOW), twelve);
  assert.deepEqual(said(at13({ estimate: estimate({ earliest: at(14, 50) }) }), NOW), twelve);
  assert.deepEqual(said(at13({ estimate: estimate({ latest: at(14, 30) }) }), NOW), twelve);
  assert.equal(said(at13({ prompt_started: at(13, 55) }), NOW)[1], 'for 5 min');
  const none = [null, null];
  assert.deepEqual(said(at13({ prompt_started: at(13, 56) }), NOW), none, 'under 5 minutes');
  assert.deepEqual(said(at13({ prompt_started: null }), NOW), none);
  assert.deepEqual(said(at13({ state: 'waiting' }), NOW), none, 'not at work');
  assert.deepEqual(said(at13({ state: 'idle' }), NOW), none);
  assert.deepEqual(said(at13({ state: 'needs-input' }), NOW), none);
  assert.deepEqual(said(at13({ live: false }), NOW), none);
  assert.deepEqual(said(at13({ estimate: estimate({ finished: at(13, 59) }) }), NOW), none, 'finished during this turn');
  assert.deepEqual(words(at13(), [{ session_id: 's1', tool: 'Bash' }]), HIDDEN);
});

test('estimate times out of order are treated as none', () => {
  for (const over of [{ earliest: at(14, 41) }, { latest: at(14, 39) }]) {
    assert.deepEqual(words(session({ estimate: estimate(over) })), HIDDEN);
  }
});

test('while a helper works, main\'s card says so with an estimate or without', () => {
  for (const none of [null, estimate(), estimate({ finished: at(13, 59) })]) {
    const s = session({ state: 'waiting', helper_running: true, estimate: none });
    assert.equal(main(s).doing, 'Working in the background');
    assert.equal(wk.projectHealth(row(s), [], NOW).workers[0].brief, 'working in the background');
  }
  // A "Working for" line is no estimate: a turn that is over, with nothing said to run, waits.
  assert.equal(main(session({ state: 'waiting', estimate: null, prompt_started: at(13, 0) })).doing, 'Waiting for you');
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
    function currentFreeLine() { return null; }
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
    assert.equal(back?.textContent, '~40 min', ws);
    assert.match(back.title, /A permission for the push/);
  }
  // With a helper at work the time stays on main's line alone.
  ctx.fleetHealth.set('ws2', row(session({ agents: [{ id: 'a1', type: 'planner', description: 'x', started: at(13, 0) }] })));
  const helped = ctx.__t.buildAttentionRow(entry('ws2'));
  assert.deepEqual(helped.find('ws-card-worker').map((l) => l.find('ws-card-back').length), [1, 0]);
  vm.runInContext('stripSession.estimate = null;', ctx);
  assert.equal(ctx.__t.buildAttentionRow(entry('ws1')).find('ws-card-back').length, 0);
});

test('the cards redraw as the time left changes, and not when the words stay', () => {
  const ctx = windowContext();
  ctx.fleetHealth.set('ws2', row(session()));
  const tick = (h, m) => { vm.runInContext(`clock = ${Date.parse(at(h, m))};`, ctx); ctx.__t.tickEstimates(); return ctx.painted.length; };
  assert.equal(tick(14, 0), 1);
  assert.equal(tick(14, 1), 1, 'still ~40 min, and it repainted');
  assert.equal(tick(14, 5), 2, '~35 min');
  assert.equal(tick(14, 41), 3, 'any moment');
  assert.equal(tick(14, 42), 3);
  assert.equal(tick(15, 11), 4, 'over');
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

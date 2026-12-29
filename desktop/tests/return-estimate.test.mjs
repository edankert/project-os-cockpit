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
  back: at(14, 40), earliest: at(14, 25), latest: at(15, 10), updated: at(13, 55), started: at(13, 0),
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
  vm.runInContext(`${sources}globalThis.__wk = { workerCards, projectHealth, projectHealthKey, projectChangeKey, projectBackKey, estimateBar };`, ctx);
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
    this.dataset = {}; this.hidden = false; this.style = {}; this.attrs = {};
    this.classList = {
      add: (...cs) => { this.className = [this.className, ...cs].join(' '); },
      toggle: (c, on) => { if (on) this.classList.add(c); },
    };
  }
  querySelector(sel) { return this.find(sel.slice(1))[0] ?? null; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  setAttribute(name, value) { this.attrs[name] = value; }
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
    var panelRows = []; var mainCard = null;
    var attentionPanel = { querySelectorAll: () => panelRows };
    var workerCardsList = { querySelector: (sel) => (sel === '.wk-card[data-key="main"]' ? mainCard : null) };
    function buildContextRing() { return document.createElement('span'); }
    function cacheAt() { return null; } function cacheBadge() { return null; }
    function workerCheckLine() { return ''; }
    ${['sessionForCards', 'cardRow', 'cardHealth', 'cardPart', 'buildEstimateBar', 'setEstimateBar', 'buildAttentionRow', 'buildWorkerCard', 'moveEstimateBars', 'tickEstimates'].map(fn).join('\n')}
    globalThis.__t = { buildAttentionRow, buildWorkerCard, tickEstimates };`, ctx);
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
  assert.match(card, /el\.append\(head, doing, back\);/);
  assert.match(renderer, /addEventListener\('cockpit:estimate', \(\) => \{\s*scheduleAgentSnapshotRefresh\(\);/);
});

// ---- the time bar (TASK-0855) --------------------------------------------

/** The bar both cards carry at a time of day, in percent to one decimal. */
const barAt = (s, now) => {
  const [a, b] = both(s, [], now).map((x) => x?.bar ?? null);
  assert.deepEqual(a, b, 'the two cards draw different bars');
  return a && Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Math.round(v * 1000) / 10]));
};
/** `minutes` of a width of `of` minutes, as barAt says it. */
const share = (minutes, of) => Math.round((minutes / of) * 1000) / 10;

test('on track: the time gone, the soft end and the best guess, over the job up to the latest time', () => {
  // Started 13:00; earliest 85 min, expected 100, latest 130.
  assert.deepEqual(barAt(session(), clockAt(14, 0)), {
    gone: share(60, 130), softStart: share(85, 130), softWidth: share(45, 130), best: share(100, 130), over: 0,
  });
});

test('inside the soft end the time gone runs over the stripes, which stay where they were', () => {
  const bar = barAt(session(), clockAt(14, 50));
  assert.equal(bar.gone, share(110, 130));
  assert.ok(bar.gone > bar.softStart);
  assert.equal(bar.softStart, share(85, 130));
  assert.equal(bar.over, 0);
});

test('past the range: the width runs to now, and the amber part starts where the soft end stops', () => {
  assert.deepEqual(barAt(session(), clockAt(15, 40)), {
    gone: share(130, 160), softStart: share(85, 160), softWidth: share(45, 160), best: share(100, 160), over: share(30, 160),
  });
  const later = barAt(session(), clockAt(17, 0));
  assert.ok(later.over > share(30, 160), 'the amber part grows');
  assert.equal(Math.round(later.gone + later.over), 100);
});

test('a time moved later: the time gone takes a smaller share and the bar steps back', () => {
  const moved = session({ estimate: estimate({ back: at(14, 55), latest: at(15, 40), first: at(14, 40) }) });
  assert.ok(barAt(moved, NOW).gone < barAt(session(), NOW).gone);
  assert.match(main(moved).back.line, /moved 15 min later/);
});

test('a clock before the start counts as nothing gone, and no part leaves the bar', () => {
  assert.equal(barAt(session(), clockAt(12, 0)).gone, 0);
  for (const s of [session(), session({ estimate: estimate({ started: at(14, 25) }) })]) {
    for (const h of [12, 14, 15, 23]) {
      for (const [part, v] of Object.entries(barAt(s, clockAt(h, 30)))) assert.ok(v >= 0 && v <= 100, `${part} ${v} at ${h}:30`);
    }
  }
});

test('no start time, or one that leaves no span: the words and no bar', () => {
  for (const started of [undefined, null, 'soon']) {
    const s = session({ estimate: estimate({ started }) });
    assert.deepEqual(words(s), SHOWN, String(started));
    assert.equal(barAt(s, NOW), null, String(started));
  }
  const flat = session({ estimate: estimate({ started: at(15, 10) }) });
  assert.equal(barAt(flat, NOW), null, 'the latest time is not after the start');
});

test('a bar only where a time from an estimate shows', () => {
  for (const s of [session({ estimate: null }), session({ estimate: estimate({ finished: at(13, 59) }) }), session({ state: 'needs-input' }), session({ live: false })]) {
    assert.equal(barAt(s, NOW), null);
  }
  assert.equal(barAt(session({ state: 'waiting' }), NOW).gone, share(60, 130), 'a helper still works');
  assert.deepEqual(both(session(), [{ session_id: 's1', tool: 'Bash' }]), HIDDEN, 'a held prompt');
  const worked = main(session({ estimate: null, prompt_started: at(13, 48) })).back;
  assert.equal(worked.line, 'Working for 12 min, no time given');
  assert.equal(worked.bar, null);
});

const styles = (bar) => Object.fromEntries(bar.children.map((c) => [c.className, `${c.style.left ?? ''}+${c.style.width ?? ''}`]));

test('each card draws the bar from the same numbers: under the time on the worker card, small and unmarked on the project card', () => {
  const ctx = windowContext();
  ctx.fleetHealth.set('ws2', row(session()));
  const project = ctx.__t.buildAttentionRow(entry('ws2'));
  const [line] = project.find('ws-card-worker');
  assert.deepEqual(line.children.map((c) => c.className.split(' ')[0]), ['ws-card-dot', 'ws-card-worker-text', 'est-bar', 'ws-card-back']);
  const small = line.children[2];
  assert.equal(small.className, 'est-bar is-small');
  assert.deepEqual(styles(small), { 'est-soft': '65.38%+34.62%', 'est-gone': '0.00%+46.15%', 'est-over': '100.00%+0.00%' });

  const card = main(session());
  const el = ctx.__t.buildWorkerCard(card, false, false);
  const at2 = el.children.findIndex((c) => c.className === 'wk-card-back');
  const big = el.children[at2 + 1];
  assert.equal(big.className, 'est-bar');
  assert.deepEqual(styles(big), { ...styles(small), 'est-best': '76.92%+' });
  // The words beside it are read out; the bar is not, and its hover is theirs.
  for (const bar of [small, big]) {
    assert.equal(bar.attrs['aria-hidden'], 'true');
    assert.equal(bar.title, card.back.title);
  }
  const none = ctx.__t.buildWorkerCard(main(session({ estimate: estimate({ started: null }) })), false, false);
  assert.equal(none.find('est-bar').length, 0);
});

test('a bar that only moved is moved where it is: no card is rebuilt', () => {
  const ctx = windowContext();
  ctx.fleetHealth.set('ws2', row(session()));
  vm.runInContext(`stripSession = ${JSON.stringify(session())}; stripSessionWs = "ws1";`, ctx);
  const tick = (h, m) => { vm.runInContext(`clock = ${Date.parse(at(h, m))};`, ctx); ctx.__t.tickEstimates(); return ctx.painted.length; };
  assert.equal(tick(14, 0), 1);
  const project = ctx.__t.buildAttentionRow(entry('ws2'));
  project.dataset.wsId = 'ws2';
  const card = ctx.__t.buildWorkerCard(main(session()), false, false);
  ctx.panelRows.push(project);
  ctx.mainCard = card;
  const bars = [project, card].map((c) => c.find('est-bar')[0]);
  const gone = () => bars.map((b) => b.querySelector('.est-gone').style.width);
  assert.deepEqual(gone(), ['46.15%', '46.15%']);
  assert.equal(tick(14, 1), 1, 'the words stayed, and it repainted');
  assert.deepEqual(gone(), ['46.92%', '46.92%']);
  assert.deepEqual([project, card].map((c) => c.find('est-bar')[0]), bars, 'the same elements');
});

test('a bar arriving redraws, a bar moving does not; neither orders projects nor brings a card back', () => {
  const rows = [session(), session({ estimate: estimate({ started: null }) }), session({ estimate: estimate({ started: at(13, 30) }) })].map((s) => row(s));
  const [full, none, moved] = rows.map((r) => wk.projectHealth(r, [], NOW));
  assert.notEqual(wk.projectBackKey(full), wk.projectBackKey(none));
  assert.equal(wk.projectBackKey(full), wk.projectBackKey(moved));
  assert.equal(new Set([full, none, moved].map((h) => wk.projectHealthKey(h))).size, 1);
  assert.equal(new Set(rows.map((r) => JSON.stringify(wk.projectChangeKey(r, 'busy')))).size, 1);
});

test('the bar has no animation, so reduced motion has nothing to stop', async () => {
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  const rules = css.match(/^\.est-[^{]*\{[^}]*\}/gm);
  assert.ok(rules.length >= 8);
  assert.doesNotMatch(rules.join('\n'), /transition|animation/);
});

// One line above the projects says how long you are free (TASK-0852).
//
// Runs the built worker-cards.js and project-health.js, and the renderer's own
// free-line and panel functions, the way the window loads them.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

const at = (h, m) => new Date(2026, 11, 29, h, m).toISOString();
const NOW = Date.parse(at(14, 0));
const estimate = (h, m, over = {}) => ({
  back: at(h, m), earliest: at(h, m - 5), latest: at(h, m + 5), updated: at(13, 55),
  may_need: null, finished: null, item: null, ...over,
});
const session = (over = {}) => ({
  session_id: 's1', live: true, agent: 'claude', state: 'busy', agents: [], agents_done: [], estimate: null, ...over,
});
const row = (s) => ({ facts: { live: true, sessionKnown: true, sidecarStale: false, session: s, ci: null, tests: null } });

let renderer;
let sources;
let temperature;
before(async () => {
  const read = (f) => fs.readFile(path.join(dist, f), 'utf-8');
  sources = `${await read('worker-cards.js')}\n${await read('project-health.js')}\n`;
  temperature = await read('cache-temperature.js');
  renderer = await read('renderer.js');
});

const fn = (name) => {
  const start = renderer.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} is not in renderer.js`);
  return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
};

class FakeEl {
  constructor(tag) {
    this.tag = tag; this.children = []; this.className = ''; this.title = ''; this.textContent = '';
    this.dataset = {}; this.hidden = false; this.on = {}; this.attrs = {};
    this.classList = { add: (...cs) => { this.className = [this.className, ...cs].join(' ').trim(); } };
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(name, handler) { this.on[name] = handler; }
  text() { return this.textContent + this.children.map((c) => c.text()).join(''); }
}

/** The window over three projects, none of them open. */
function makeWindow(rows) {
  const ctx = vm.createContext({ document: { createElement: (tag) => new FakeEl(tag) }, opened: [] });
  vm.runInContext(`${temperature}\n${sources}
    var activeId = null; var stripSession = null; var stripActivity = null; var stripSessionWs = null;
    var workspaces = [{ id: "ws1", name: "alpha" }, { id: "ws2", name: "project-os-dev", userName: "" }, { id: "ws3", name: "gamma" }];
    var agentStates = new Map(); var fleetHealth = new Map(); var approvalsByWs = new Map();
    Date.now = () => ${NOW};
    function openWorkspace(id) { opened.push(id); }
    var attentionPanel = document.createElement("div");
    function holdAttention() { return false; }
    function finishedTodayCount() { return 0; }
    ${['effectiveName', 'sessionForCards', 'cardRow', 'cardHealth', 'liveApprovalRows', 'currentFreeLine', 'buildFreeLine', 'paintAttention'].map(fn).join('\n')}
    globalThis.__t = { currentFreeLine, buildFreeLine, paintAttention };`, ctx);
  rows.forEach((s, i) => { if (s) ctx.fleetHealth.set(`ws${i + 1}`, row(s)); });
  return ctx;
}
const words = (ctx) => {
  const f = ctx.__t.currentFreeLine();
  return f ? f.head + f.name + f.tail + f.more : null;
};
const line = (...rows) => words(makeWindow(rows));
const soon = session({ estimate: estimate(14, 12) });
const later = session({ estimate: estimate(14, 40) });
const anyMoment = session({ estimate: estimate(13, 58) });
const over = session({ estimate: estimate(13, 48) });
const untimed = session();
const idle = session({ state: 'idle' });

test('nobody waits and estimates are open: how long you are free, and who is next', () => {
  assert.equal(line(later, soon), 'Free for ~10 min · project-os-dev is next');
  assert.equal(line(soon, later), 'Free for ~10 min · alpha is next');
});

test('the next one is past its expected time, or past its range, which comes first', () => {
  assert.equal(line(later, anyMoment), 'project-os-dev needs you any moment');
  assert.equal(line(later, over), 'project-os-dev is 12 min over');
  // Past its range beats an earlier expected time still in range.
  const longAgo = session({ estimate: estimate(13, 40, { latest: at(14, 30) }) });
  assert.equal(line(longAgo, over), 'project-os-dev is 12 min over');
});

test('something waits on you: the line never says Free', () => {
  const ctx = makeWindow([later, soon, untimed]);
  ctx.agentStates.set('ws1', { state: 'waiting', ts: at(13, 59) });
  assert.equal(words(ctx), '1 waits for you · project-os-dev is next in ~10 min · 1 working with no time given');
  ctx.agentStates.set('ws3', { state: 'needs-input', ts: at(13, 59) });
  assert.equal(words(ctx), '2 wait for you · project-os-dev is next in ~10 min');
  // A held permission prompt waits too.
  const held = makeWindow([later, soon]);
  held.approvalsByWs.set('ws1', [{ approval_id: 'p', tool: 'Bash', status: 'open' }]);
  assert.equal(words(held), '1 waits for you · project-os-dev is next in ~10 min');
  // A cold state is the panel's own test: it left the cards, so it does not wait.
  const cold = makeWindow([later, soon]);
  cold.agentStates.set('ws1', { state: 'waiting', ts: at(11, 0) });
  assert.equal(words(cold), 'Free for ~10 min · project-os-dev is next');
  // The next one past its time, with something waiting.
  const late = makeWindow([later, over]);
  late.agentStates.set('ws1', { state: 'waiting', ts: at(13, 59) });
  assert.equal(words(late), '1 waits for you · project-os-dev is 12 min over');
});

test('a project with a helper running does not wait', () => {
  const ctx = makeWindow([session({ state: 'waiting', helper_running: true, estimate: estimate(14, 12) })]);
  // What the renderer stores for it.
  ctx.agentStates.set('ws1', vm.runInContext(`shownAgentState({ state: "waiting", helper_running: true, ts: "${at(13, 59)}" })`, ctx));
  assert.equal(words(ctx), 'Free for ~10 min · alpha is next');
});

test('others work with no estimate, only they work, or nothing does', () => {
  assert.equal(line(soon, untimed, untimed), 'Free for ~10 min · alpha is next · 2 working with no time given');
  assert.equal(line(untimed, untimed), '2 working with no time given');
  assert.equal(line(session({ state: 'waiting', helper_running: true })), '1 working with no time given');
  assert.equal(line(idle, null), null);
  assert.equal(line(session({ live: false })), null);
  assert.equal(line(session({ state: 'needs-input' })), null);
  const ctx = makeWindow([idle]);
  ctx.agentStates.set('ws1', { state: 'waiting', ts: at(13, 59) });
  assert.equal(words(ctx), null, 'something waits and nothing works');
});

test('hovering lists every project with an open estimate, its time, range and what may need you', () => {
  const ctx = makeWindow([session({ estimate: estimate(14, 12, { may_need: 'A push.' }) }), over, untimed]);
  assert.equal(ctx.__t.currentFreeLine().title, [
    'alpha: Needs you in ~10 min · 14:12 (14:07–14:17)',
    '  May need you sooner: A push.',
    'project-os-dev: 12 min over, was 13:48 (13:43–13:53)',
  ].join('\n'));
});

test('clicking opens the project named as next, and the name is its own element', () => {
  const ctx = makeWindow([later, soon]);
  const el = ctx.__t.buildFreeLine(ctx.__t.currentFreeLine());
  assert.equal(el.title, ctx.__t.currentFreeLine().title);
  assert.deepEqual(el.children[0].children.map((c) => c.className), ['ws-free-head', 'ws-free-name', 'ws-free-tail']);
  assert.equal(el.attrs.role, 'button');
  el.on.click();
  el.on.keydown({ key: 'Enter', preventDefault() {} });
  assert.deepEqual([...ctx.opened], ['ws2', 'ws2']);
  const none = makeWindow([untimed]);
  assert.equal(none.__t.buildFreeLine(none.__t.currentFreeLine()).on.click, undefined);
});

test('the line is the first thing under Projects, also when every card is dismissed', () => {
  const ctx = makeWindow([later, soon]);
  // No entries at all: each card was closed, and its agent still works.
  ctx.__t.paintAttention([]);
  assert.equal(ctx.attentionPanel.hidden, false);
  const [head, free] = ctx.attentionPanel.children[0].children;
  assert.equal(head.textContent, 'Projects');
  assert.equal(free.text(), 'Free for ~10 min · project-os-dev is next');
  const none = makeWindow([idle]);
  none.__t.paintAttention([]);
  assert.equal(none.attentionPanel.hidden, true);
});

test('the name is cut before the time: two lines, and only the name may shorten', async () => {
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  assert.match(css, /\.ws-free-name \{[^}]*max-width: 14ch;[^}]*text-overflow: ellipsis/);
  assert.match(css, /\.ws-free-text \{[^}]*-webkit-line-clamp: 2/);
});

test('the line redraws with an estimate, a state or the time, by the panel\'s own redraws', () => {
  assert.match(fn('tickEstimates'), /currentFreeLine\(\)/);
  // A state change repaints the panel, which builds the line.
  assert.match(fn('paintAttention'), /currentFreeLine\(\)/);
});

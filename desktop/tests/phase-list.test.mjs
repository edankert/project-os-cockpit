// The overview's phase list at the top of the left pane (FEAT-0168 / TASK-0709).
//
// Runs the built phase-list.js and worker-cards.js the way the renderer loads
// them, and the built `renderOverviewScopePane` with its helpers against a DOM
// just big enough for them. Each test fails when one promise breaks:
//
// - each active phase is two lines: its ID in the phase colour, its title and
//   a dot per worker on it, then a bar and the percentage done;
// - a phase with one or two items left says "N item(s) left · close out", and
//   an active phase with every item resolved says "close out";
// - Planned and Completed are folded lines with an arrow, a name and a count,
//   and opened they list their phases;
// - a phase is placed by its status, and a finished worker has no dot;
// - a click raises `cockpit:phase-click` with the phase's ID;
// - the pane draws nothing on any page but the overview, and the navigator
//   draws the other pages as before.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

class FakeEl {
  constructor(tag) {
    this.tag = tag; this.children = []; this.className = ''; this.title = ''; this.textContent = '';
    this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {}; this.open = false; this.hidden = false;
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  setAttribute(k, v) { this.attributes[k] = v; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
  text() { return [this.textContent, ...this.children.map((c) => (c instanceof FakeEl ? c.text() : ''))].join(''); }
}

let pl;
let ctx;
let wc;
let renderer;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  const phaseList = await fs.readFile(path.join(dist, 'phase-list.js'), 'utf-8');
  const workers = await fs.readFile(path.join(dist, 'worker-cards.js'), 'utf-8');
  pl = new Function(`${completed}\n${phaseList}\nreturn { phaseListModel, phaseHint, phaseDotsKey };`)();
  wc = new Function(`${workers}\nreturn { workerCards };`)();
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: {
      createElement: (tag) => new FakeEl(tag),
      dispatchEvent: (e) => { ctx.events.push(e); return true; },
    },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    localStorage: { setItem() {}, getItem() { return null; } },
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    events: [], navigated: [],
  });
  vm.runInContext(`${completed}\n${phaseList}\n`
    + 'var currentNavMode = "overview"; var overviewScope = null; var currentRel = "~overview";\n'
    + 'var scopePhaseList = null; var phaseListWorkers = []; var scopePlannedOpen = false; var scopeCompletedOpen = false;\n'
    + 'var wsNavPlaceholder = { hidden: false }; var wsNavContent = document.createElement("div");\n'
    + 'var COMPLETED_STATUSES = new Set(["done", "superseded", "cancelled"]);\n'
    + ['isCompletedStatus', 'renderOverviewScopePane', 'buildPhaseListRow', 'buildPhaseListFold'].map(fn).join('\n')
    + '\nglobalThis.__t = { renderOverviewScopePane, set: (k, v) => { eval(k + " = v"); }, pane: () => wsNavContent };', ctx);
});

const phase = (key, status, done, inProgress, backlog, title = `${key} title`) =>
  ({ key, title, status, rel: `phases/${key}.md`, tasks: { done, in_progress: inProgress, backlog } });
const PHASES = [
  phase('PHASE-046', 'active', 44, 3, 1),
  phase('PHASE-016', 'active', 11, 1, 0),
  phase('PHASE-037', 'active', 20, 0, 0),
  phase('PHASE-029', 'planned', 0, 0, 4),
  phase('PHASE-033', 'deferred', 0, 0, 2),
  phase('PHASE-007', 'done', 9, 0, 0),
  phase('PHASE-012', 'superseded', 3, 0, 1),
  phase('unphased', null, 1, 0, 0),
];
const WORKERS = [
  { name: 'main', colour: 'main', done: false, phase: 'PHASE-046' },
  { name: 'planner', colour: 'planner', done: false, phase: 'PHASE-016' },
  { name: 'Explore', colour: 'explore', done: false, phase: 'PHASE-016' },
  { name: 'independent-reviewer', colour: 'reviewer', done: true, phase: 'PHASE-046' },
];
const isClosed = (s) => ['done', 'superseded', 'cancelled'].includes(String(s));

function draw(phases = PHASES, workers = WORKERS) {
  ctx.events.length = 0; ctx.navigated.length = 0;
  ctx.__t.set('currentNavMode', 'overview');
  ctx.__t.set('scopePhaseList', phases);
  ctx.__t.set('phaseListWorkers', workers);
  ctx.__t.renderOverviewScopePane();
  const [wrap] = ctx.__t.pane().children;
  return wrap;
}

test('a phase is placed by its status, in the payload\'s order', () => {
  const m = pl.phaseListModel(PHASES, WORKERS, isClosed);
  assert.deepEqual(m.active.map((r) => r.id), ['PHASE-046', 'PHASE-016', 'PHASE-037']);
  assert.deepEqual(m.planned.map((r) => r.id), ['PHASE-029', 'PHASE-033']);
  assert.deepEqual(m.completed.map((r) => r.id), ['PHASE-007', 'PHASE-012']);
  assert.deepEqual(m.active.map((r) => [r.pct, r.total, r.left]), [[92, 48, 4], [92, 12, 1], [100, 20, 0]]);
});

test('a worker on a phase has a dot there, and a finished worker has none', () => {
  const m = pl.phaseListModel(PHASES, WORKERS, isClosed);
  assert.deepEqual(m.active[0].dots, [{ name: 'main', colour: 'main' }]);
  assert.deepEqual(m.active[1].dots.map((d) => d.colour), ['planner', 'explore']);
  assert.deepEqual(m.active[2].dots, []);
  // The key moves when a worker moves, and not when a finished one does.
  const moved = WORKERS.map((w) => (w.name === 'main' ? { ...w, phase: 'PHASE-037' } : w));
  assert.notEqual(pl.phaseDotsKey(WORKERS), pl.phaseDotsKey(moved));
  const doneMoved = WORKERS.map((w) => (w.done ? { ...w, phase: 'PHASE-037' } : w));
  assert.equal(pl.phaseDotsKey(WORKERS), pl.phaseDotsKey(doneMoved));
});

test('one or two items left says so, and none left says close out', () => {
  assert.equal(pl.phaseHint(1, 12), '1 item left · close out');
  assert.equal(pl.phaseHint(2, 12), '2 items left · close out');
  assert.equal(pl.phaseHint(3, 12), '');
  assert.equal(pl.phaseHint(0, 20), 'close out');
  assert.equal(pl.phaseHint(0, 0), '', 'an empty phase has nothing to close');
  const m = pl.phaseListModel(PHASES, WORKERS, isClosed);
  assert.deepEqual(m.active.map((r) => r.hint), ['', '1 item left · close out', 'close out']);
  assert.ok(m.planned.every((r) => r.hint === ''), 'a planned phase got a close-out hint');
});

test('each active phase is drawn in two lines, with its dots and its hint', () => {
  const wrap = draw();
  assert.equal(wrap.find('scope-heading')[0].textContent, 'Active phases');
  const rows = wrap.children.filter((c) => c.className.includes('pl-phase'));
  assert.equal(rows.length, 3, 'only the active phases sit above the folded lines');
  const [first, second, third] = rows;
  const [line1, line2] = first.children;
  const id = line1.children[0];
  assert.equal(id.textContent, 'PHASE-046');
  assert.ok(id.className.includes('ov-typed'));
  assert.equal(id.dataset.type, 'phase', 'the ID is not in the phase colour');
  assert.equal(line1.children[1].textContent, 'PHASE-046 title');
  const dots = first.find('pl-dot');
  assert.deepEqual(dots.map((d) => [d.dataset.colour, d.title]), [['main', 'main is on PHASE-046']]);
  assert.ok(line2.className.includes('pl-progress'), 'the bar is not on its own line');
  assert.equal(line2.find('pl-bar')[0].children[0].style.width, '92%');
  assert.equal(line2.find('scope-pct')[0].textContent, '92%');
  assert.equal(first.find('pl-hint').length, 0);
  assert.equal(second.find('pl-dot').length, 2);
  assert.equal(second.find('pl-hint')[0].textContent, '1 item left · close out');
  assert.equal(third.find('pl-hint')[0].textContent, 'close out');
});

test('Planned and Completed are folded lines with a count, listing their phases when opened', () => {
  const wrap = draw();
  const folds = wrap.find('pl-fold');
  assert.deepEqual(folds.map((f) => f.tag), ['details', 'details']);
  assert.ok(folds.every((f) => f.open === false), 'a folded line starts open');
  const [planned, completed] = folds;
  const head = (f) => f.children[0];
  assert.equal(head(planned).tag, 'summary');
  assert.equal(head(planned).find('ov-chev').length, 1, 'no open/close arrow');
  assert.equal(head(planned).find('pl-fold-name')[0].textContent, 'Planned');
  assert.equal(head(planned).find('pl-fold-count')[0].textContent, '2');
  assert.equal(head(completed).find('pl-fold-name')[0].textContent, 'Completed');
  assert.equal(head(completed).find('pl-fold-count')[0].textContent, '2');
  const ids = (f) => f.find('pl-phase').map((r) => r.children[0].children[0].textContent);
  assert.deepEqual(ids(planned), ['PHASE-029', 'PHASE-033']);
  assert.deepEqual(ids(completed), ['PHASE-007', 'PHASE-012']);
  // A completed phase says how many items it held; neither folds draws a bar.
  assert.equal(completed.find('scope-done')[0].textContent, '✓ 9');
  assert.equal(planned.find('pl-bar').length + completed.find('pl-bar').length, 0);
  // Its open state is kept when toggled.
  planned.open = true;
  planned.listeners.toggle[0]();
  assert.equal(draw().find('pl-fold')[0].open, true);
  ctx.__t.set('scopePlannedOpen', false);
});

test('a click on a phase raises cockpit:phase-click with its ID', () => {
  const wrap = draw();
  const second = wrap.children.filter((c) => c.className.includes('pl-phase'))[1];
  second.listeners.click[0]();
  assert.equal(ctx.events.length, 1);
  assert.equal(ctx.events[0].type, 'cockpit:phase-click');
  assert.equal(ctx.events[0].detail.id, 'PHASE-016');
  assert.deepEqual(ctx.navigated, ['~overview/PHASE-016']);
});

test('a project with no phases draws no headings, and no other page is touched', () => {
  const wrap = draw([phase('unphased', null, 3, 1, 0)], []);
  assert.equal(wrap.children.length, 0);
  ctx.__t.set('currentNavMode', 'features');
  const before = ctx.__t.pane().children;
  ctx.__t.set('scopePhaseList', PHASES);
  ctx.__t.renderOverviewScopePane();
  assert.equal(ctx.__t.pane().children, before, 'the phase list drew on the features page');
  // And the navigator draws every other page: only the overview branch of
  // `loadWsNav` reaches the phase list.
  const load = renderer.slice(renderer.indexOf('async function loadWsNav('), renderer.indexOf('function renderWsNav('));
  const overviewBranch = load.slice(0, load.indexOf("if (currentNavMode === 'review')"));
  assert.match(overviewBranch, /loadOverviewScopePane\(\)/);
  assert.ok(!load.slice(overviewBranch.length).includes('loadOverviewScopePane'));
  assert.match(load, /renderWsNav\(data\);/);
});

test('each worker card carries the phase its note belongs to', () => {
  const session = {
    live: true, agent: 'claude', session_id: 's', on: { id: 'TASK-0001', type: 'task', phase: 'PHASE-046' },
    agents: [{ id: 'a1', type: 'planner', description: '', started: '2026-10-27T10:00:00Z', on: { id: 'FEAT-0002', type: 'feature', phase: 'PHASE-016' } },
      { id: 'a2', type: 'Explore', description: '', started: '2026-10-27T10:01:00Z' }],
    agents_done: [],
  };
  const cards = wc.workerCards(session, [], null, Date.parse('2026-10-27T10:05:00Z'));
  assert.deepEqual(cards.map((c) => [c.name, c.phase]), [['main', 'PHASE-046'], ['planner', 'PHASE-016'], ['Explore', '']]);
});

test('the phase list is loaded before the renderer, and its styles exist', async () => {
  const html = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
  const at = html.indexOf('<script src="./phase-list.js">');
  assert.ok(at > html.indexOf('<script src="./completed-work.js">') && at < html.indexOf('<script src="./renderer.js">'));
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  assert.match(css, /\.pl-dot \{[^}]*background: var\(--wc/);
  assert.match(css, /\.pl-fold\[open\] > \.pl-fold-head \.ov-chev::before \{ transform: rotate\(90deg\); \}/);
  assert.match(css, /\.pl-fold > \.pl-fold-head \{[^}]*text-transform: uppercase/);
});

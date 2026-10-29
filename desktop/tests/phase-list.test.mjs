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
//   draws the other pages as before;
// - what waits on you sits under its active phase, a red verb, the ID in its
//   type's colour and the title, and a click opens the note (TASK-0698);
// - a counted item with no active phase sits on a "No phase" line after the
//   active phases;
// - an item resting for a planned phase sits under it in grey, and the
//   Planned line says "N waiting, not counted";
// - the heading's total is the badges' total.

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
  pl = new Function(`${completed}\n${phaseList}\nreturn { phaseListModel, phaseHint, phaseDotsKey, phaseItemsKey };`)();
  wc = new Function(`${workers}\nreturn { workerCards };`)();
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: {
      createElement: (tag) => new FakeEl(tag),
      createTextNode: (s) => { const n = new FakeEl('#text'); n.textContent = s; return n; },
      dispatchEvent: (e) => { ctx.events.push(e); return true; },
    },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    localStorage: { setItem() {}, getItem() { return null; } },
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    events: [], navigated: [],
  });
  vm.runInContext(`${completed}\n${phaseList}\n`
    + 'var currentNavMode = "overview"; var activeId = "p1"; var overviewScope = null; var currentRel = "~overview";\n'
    + 'var scopePhaseList = null; var phaseListWorkers = []; var scopePlannedOpen = false; var scopeCompletedOpen = false;\n'
    + 'var phaseListItems = []; var phaseListTotal = 0;\n'
    + 'var whereShownPhases = new Set(); var toggled = []; function togglePhaseRow(id) { toggled.push(id); }\n'
    + 'var wsNavPlaceholder = { hidden: false }; var wsNavContent = document.createElement("div");\n'
    + 'var COMPLETED_STATUSES = new Set(["done", "superseded", "cancelled"]);\n'
    + ['isCompletedStatus', 'renderOverviewScopePane', 'buildPhaseListRow', 'buildPhaseListFold', 'buildPhaseWaitRow'].map(fn).join('\n')
    + '\nglobalThis.__t = { renderOverviewScopePane, set: (k, v) => { eval(k + " = v"); }, pane: () => wsNavContent, toggled: () => toggled };', ctx);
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

function draw(phases = PHASES, workers = WORKERS, items = [], total = 0) {
  ctx.events.length = 0; ctx.navigated.length = 0;
  ctx.__t.set('currentNavMode', 'overview');
  ctx.__t.set('scopePhaseList', phases);
  ctx.__t.set('phaseListWorkers', workers);
  ctx.__t.set('phaseListItems', items);
  ctx.__t.set('phaseListTotal', total);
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
  assert.equal(wrap.find('scope-heading')[0].text(), 'Active phases', 'nothing waits, so no total');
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

test('an active phase\'s bar starts under its title, 6 px tall, and the phase has room below it (TASK-0749)', async () => {
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  const rule = (sel) => Array.from(css.matchAll(new RegExp(`(?:^|\\n)${sel.replace(/[.*+()>-]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`, 'g')), (m) => m[1]).join(' ');
  const row = rule('.pl-phase.is-active');
  // The first line's ID, title and dots are the grid's three columns…
  assert.match(row, /display: grid;/);
  assert.match(row, /grid-template-columns: auto minmax\(0, 1fr\) auto;/);
  assert.match(row, /column-gap: 7px; row-gap: 2px;/);
  assert.match(row, /padding-bottom: 9px;/);
  assert.match(rule('.pl-phase.is-active > .pl-line:first-child'), /display: contents;/);
  // …the bar spans the title's and the dots' columns, so it starts where the title starts…
  assert.match(rule('.pl-phase.is-active > .pl-progress'), /grid-column: 2 \/ -1;/);
  // …and the hint keeps the left edge.
  assert.match(rule('.pl-phase.is-active > .pl-hint'), /grid-column: 1 \/ -1;/);
  const bar = rule('.pl-progress .pl-bar');
  assert.match(bar, /height: 6px; border-radius: 3px;/);
  // The folded lines are not laid out this way.
  assert.doesNotMatch(css, /\.pl-phase\.is-(planned|completed)[^{]*\{[^}]*display: grid/);
  // And the parts the grid places are the row's first children, in this order.
  const [first] = draw().children.filter((c) => c.className.includes('pl-phase'));
  assert.deepEqual(first.children.map((c) => c.className), ['pl-line', 'pl-line pl-progress']);
  assert.deepEqual(first.children[0].children.map((c) => c.className.split(' ')[0]), ['nav-id', 'scope-name', 'pl-dots']);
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
  ctx.events.length = 0; ctx.navigated.length = 0;
  second.listeners.click[0]();
  assert.equal(ctx.events.length, 1);
  assert.equal(ctx.events[0].type, 'cockpit:phase-click');
  assert.equal(ctx.events[0].detail.id, 'PHASE-016');
  // On the project overview the click adds the phase's row to Where the
  // workers are (TASK-0711) and stays on the page.
  assert.deepEqual([...ctx.__t.toggled()], ['PHASE-016']);
  assert.deepEqual(ctx.navigated, []);
});

test('off the overview a click opens the phase, and a shown phase is marked', () => {
  ctx.__t.set('currentRel', '~overview/PHASE-046');
  ctx.__t.set('whereShownPhases', new Set(['PHASE-037']));
  try {
    const wrap = draw();
    const rows = wrap.children.filter((c) => c.className.includes('pl-phase'));
    const shown = rows.find((r) => r.title.startsWith('PHASE-037'));
    assert.match(shown.className, /\bis-shown\b/);
    assert.ok(!rows.find((r) => r.title.startsWith('PHASE-016')).className.includes('is-shown'));
    const before = ctx.__t.toggled().length;
    ctx.navigated.length = 0;
    rows.find((r) => r.title.startsWith('PHASE-016')).listeners.click[0]();
    assert.deepEqual(ctx.navigated, ['~overview/PHASE-016']);
    assert.equal(ctx.__t.toggled().length, before, 'a click off the overview toggled a row');
  } finally {
    ctx.__t.set('currentRel', '~overview');
    ctx.__t.set('whereShownPhases', new Set());
  }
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

// The obligations payload's rows (TASK-0697): two counted under PHASE-016,
// one counted ADR with no phase, one counted under a closed phase, two
// resting for PHASE-029, and one ADR-0028 rests, which this list leaves out.
const item = (id, type, verb, group, counted, reason = '') =>
  ({ id, title: `${id} title`, rel: `x/${id}.md`, type, verb, group, counted, resting: !counted, reason, view: 'intent' });
const ITEMS = [
  item('REQ-0041', 'requirement', 'Accept', 'PHASE-016', true),
  item('DES-0017', 'design', 'Accept', 'PHASE-016', true),
  item('ADR-0026', 'decision', 'Decide', 'none', true),
  item('ISS-0300', 'issue', 'Triage', 'PHASE-007', true),
  item('REQ-0032', 'requirement', 'Accept', 'PHASE-029', false, 'waiting for a later phase'),
  item('REQ-0034', 'requirement', 'Accept', 'PHASE-029', false, 'waiting for a later phase'),
  item('REQ-0035', 'requirement', 'Accept', 'PHASE-033', false, 'no feature in flight'),
];
const rowText = (r) => r.children.map((c) => c.textContent);

test('what waits on you sits under its active phase: the red verb, the typed ID, the title', () => {
  const m = pl.phaseListModel(PHASES, WORKERS, isClosed, ITEMS);
  assert.deepEqual(m.active[1].waiting.map((w) => w.id), ['REQ-0041', 'DES-0017']);
  assert.deepEqual(m.active[0].waiting, []);
  const wrap = draw(PHASES, WORKERS, ITEMS, 4);
  const kids = wrap.children;
  const at = kids.findIndex((c) => c.className.includes('pl-phase') && c.children[0].children[0].textContent === 'PHASE-016');
  const [a, b] = kids.slice(at + 1, at + 3);
  assert.equal(a.tag, 'button');
  assert.ok(a.className.includes('pl-wait') && !a.className.includes('is-resting'));
  assert.deepEqual(rowText(a), ['Accept', 'REQ-0041', 'REQ-0041 title']);
  assert.equal(a.children[0].className, 'pl-verb');
  assert.ok(a.children[1].className.includes('ov-typed'), 'the ID is not in its type colour');
  assert.equal(a.children[1].dataset.type, 'requirement');
  assert.deepEqual(rowText(b), ['Accept', 'DES-0017', 'DES-0017 title']);
  a.listeners.click[0]();
  assert.deepEqual(ctx.navigated, ['x/REQ-0041.md'], 'a click does not open the note');
  // No row is drawn in link blue: nothing here carries the link class.
  assert.equal(wrap.all().filter((c) => /\b(nav-link|accent-link|wikilink)\b/.test(c.className)).length, 0);
});

test('a counted item with no active phase sits on the No phase line, after the active phases', () => {
  const m = pl.phaseListModel(PHASES, WORKERS, isClosed, ITEMS);
  assert.deepEqual(m.noPhase.map((w) => w.id), ['ADR-0026', 'ISS-0300'], 'a phase this list does not show still counts');
  const kids = draw(PHASES, WORKERS, ITEMS, 4).children;
  const line = kids.findIndex((c) => c.className === 'pl-nophase');
  assert.ok(line > 0, 'no No phase line');
  assert.equal(kids[line].textContent, 'No phase');
  const lastActive = kids.map((c) => c.className.includes('is-active')).lastIndexOf(true);
  assert.ok(line > lastActive, 'the No phase line is not after the active phases');
  assert.deepEqual(kids.slice(line + 1, line + 3).map((r) => rowText(r)[1]), ['ADR-0026', 'ISS-0300']);
  assert.ok(kids[line + 3].className.includes('pl-fold'), 'the Planned line does not follow');
  // Nothing without a phase: no line.
  assert.equal(draw(PHASES, WORKERS, ITEMS.slice(0, 2), 2).children.filter((c) => c.className === 'pl-nophase').length, 0);
});

test('a planned phase lists its resting items in grey, and the Planned line says how many', () => {
  const m = pl.phaseListModel(PHASES, WORKERS, isClosed, ITEMS);
  assert.equal(m.plannedWaiting, 2, 'an item ADR-0028 rests is not waiting for its phase');
  assert.deepEqual(m.planned[0].waiting.map((w) => [w.id, w.resting]), [['REQ-0032', true], ['REQ-0034', true]]);
  assert.deepEqual(m.planned[1].waiting, []);
  const planned = draw(PHASES, WORKERS, ITEMS, 4).find('pl-fold')[0];
  const head = planned.children[0];
  assert.equal(head.find('pl-fold-note')[0].textContent, '2 waiting, not counted');
  assert.equal(head.find('pl-fold-count')[0].textContent, '2', 'the count is still the phases');
  const body = planned.children[1].children;
  assert.deepEqual(body.map((c) => (c.className.includes('pl-wait') ? `  ${rowText(c)[1]}` : c.children[0].children[0].textContent)),
    ['PHASE-029', '  REQ-0032', '  REQ-0034', 'PHASE-033']);
  assert.ok(body[1].className.includes('is-resting'), 'a resting row is not grey');
  assert.match(body[1].title, /Not counted/);
  // Nothing waiting: no note.
  assert.equal(draw(PHASES, WORKERS, ITEMS.slice(0, 4), 4).find('pl-fold')[0].children[0].find('pl-fold-note').length, 0);
});

test('the heading shows the badges\' total, and the list redraws only when the rows change', () => {
  const heading = draw(PHASES, WORKERS, ITEMS, 4).find('scope-heading')[0];
  assert.equal(heading.find('mode-badge')[0].textContent, '4');
  assert.equal(heading.text(), 'Active phases4 waiting on you');
  // The total drawn is the payload's, the badges' own number, not a count
  // of the rows drawn here.
  assert.equal(draw(PHASES, WORKERS, ITEMS, 9).find('mode-badge')[0].textContent, '9');
  assert.equal(pl.phaseItemsKey(ITEMS), pl.phaseItemsKey(ITEMS.map((i) => ({ ...i }))));
  assert.notEqual(pl.phaseItemsKey(ITEMS), pl.phaseItemsKey(ITEMS.map((i, n) => (n === 0 ? { ...i, group: 'none' } : i))));
  // The badge refresh hands the list the same rows and total it counts.
  const refresh = renderer.slice(renderer.indexOf('async function refreshObligationBadges('));
  const body = refresh.slice(0, refresh.indexOf('\n}\n'));
  assert.match(body, /phaseListItems = payload\.items \?\? \[\];/);
  assert.match(body, /phaseListTotal = payload\.total \?\? 0;/);
  assert.match(body, /if \(scopePhaseList\)\s+renderOverviewScopePane\(\);/);
});

// The review ledger's open entries (TASK-0719): the sidecar serves one row
// each, and the list draws them as one row under No phase.
const request = (id) => ({ id, title: `request ${id}`, url: '~review', rel: '', type: 'agent request', verb: 'Review', group: 'none', counted: true, resting: false, view: 'overview' });

test('the open agent requests are one row under No phase that opens the review page', () => {
  const items = [...ITEMS.slice(0, 2), request('aa11'), request('bb22')];
  const m = pl.phaseListModel(PHASES, WORKERS, isClosed, items);
  assert.deepEqual(m.noPhase.map((w) => [w.verb, w.id, w.title, w.target]), [['Review', '', '2 agent requests', '~review']]);
  const kids = draw(PHASES, WORKERS, items, 4).children;
  const line = kids.findIndex((c) => c.className === 'pl-nophase');
  const row = kids[line + 1];
  assert.deepEqual(rowText(row), ['Review', '2 agent requests'], 'the row names a note ID');
  assert.equal(row.children[0].className, 'pl-verb');
  row.listeners.click[0]();
  assert.deepEqual(ctx.navigated, ['~review']);
  // It comes after the other rows on the line, and one request is singular.
  const mixed = pl.phaseListModel(PHASES, WORKERS, isClosed, [request('aa11'), ...ITEMS]);
  assert.deepEqual(mixed.noPhase.map((w) => w.title), ['ADR-0026 title', 'ISS-0300 title', '1 agent request']);
  // None open: no row, and no No phase line either.
  assert.equal(pl.phaseListModel(PHASES, WORKERS, isClosed, ITEMS.slice(0, 2)).noPhase.length, 0);
});

test('a change in the review ledger refreshes the badges and the list', () => {
  const at = renderer.indexOf("es.addEventListener('cockpit:review-request'");
  assert.ok(at > 0, 'nothing listens for a ledger change');
  assert.match(renderer.slice(at, renderer.indexOf('});', at)), /refreshObligationBadges\(\)/);
});

test('on the overview a click on the ID opens the phase page, and the row says so (TASK-0722)', () => {
  const wrap = draw();
  const row = wrap.children.filter((c) => c.className.includes('pl-phase'))[1];
  const id = row.children[0].children[0];
  assert.equal(id.textContent, 'PHASE-016');
  assert.match(id.className, /\bpl-open\b/);
  assert.equal(id.title, "Open PHASE-016's page");
  assert.match(row.title, /click the ID to open its page/);
  ctx.navigated.length = 0;
  const before = ctx.__t.toggled().length;
  let stopped = false;
  id.listeners.click[0]({ stopPropagation: () => { stopped = true; } });
  assert.deepEqual(ctx.navigated, ['~overview/PHASE-016']);
  assert.ok(stopped, 'the ID click reached the row and toggled it too');
  assert.equal(ctx.__t.toggled().length, before);
});

test('off the overview the ID is not a separate door', () => {
  ctx.__t.set('currentRel', '~overview/PHASE-046');
  try {
    const id = draw().children.filter((c) => c.className.includes('pl-phase'))[1].children[0].children[0];
    assert.ok(!id.className.includes('pl-open'));
    assert.equal(id.listeners.click, undefined);
  } finally {
    ctx.__t.set('currentRel', '~overview');
  }
});

test('the Overview icon opens the project overview from a phase page (TASK-0725)', () => {
  const body = (name) => { const s = renderer.indexOf(`function ${name}(`); return renderer.slice(s, renderer.indexOf('\n}\n', s) + 3); };
  // loadWsNav lands on the scope, so the icon must clear it first.
  assert.match(body('loadWsNav'), /overviewScope \? `~overview\/\$\{overviewScope\}` : '~overview'/);
  const seen = [];
  const run = new Function('mode', 'start', `let overviewScope = start; const setNavMode = (m) => seen.push([m, overviewScope]);\n${body('openNavMode')}\nopenNavMode(mode); return overviewScope;`.replace('seen.push', 'this.push'));
  run.call(seen, 'overview', 'PHASE-045');
  run.call(seen, 'issues', 'PHASE-045');
  assert.deepEqual(seen, [['overview', null], ['issues', 'PHASE-045']]);
  assert.match(renderer, /includes\(mode\)\)\s*openNavMode\(mode\);/, 'the icons do not go through openNavMode');
});

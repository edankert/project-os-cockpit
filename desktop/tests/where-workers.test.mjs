// The overview's centre shows where the workers are (FEAT-0168 / TASK-0711).
//
// Runs the built where-workers.js the way the renderer loads it, and the built
// `buildWhereWorkers`, `buildWhereRow` and `togglePhaseRow` against a DOM just
// big enough for them. Each test fails when one promise breaks:
//
// - one row per phase a worker is on, in the payload's order: the phase's ID
//   and title, a square per item, its tasks done out of all;
// - each worker's ring sits on the square of the note it is on, in its colour,
//   and a worker has at most one ring;
// - a click on a phase in the left pane adds its row, and a second click takes
//   it away unless a worker is on it;
// - a project with no phase notes shows the workers' notes as squares, with no
//   phase row;
// - the section redraws when a square or a ring changes.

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
    this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {};
    const el = this;
    this.classList = {
      add: (...cs) => { el.className = [...new Set([...el.className.split(/\s+/).filter(Boolean), ...cs])].join(' '); },
      contains: (c) => el.className.split(/\s+/).includes(c),
    };
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  setAttribute(k, v) { this.attributes[k] = v; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
  text() { return [this.textContent, ...this.children.map((c) => (c instanceof FakeEl ? c.text() : ''))].join(''); }
}

let ww;
let ctx;
let renderer;
let css;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  const where = await fs.readFile(path.join(dist, 'where-workers.js'), 'utf-8');
  ww = new Function(`${where}\nreturn { whereRows, toggleShownPhase, whereKey, whereRingTitle };`)();
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    setNavMode: () => {},
    renderOverviewScopePane: () => { ctx.paneDrawn += 1; },
    docView: { querySelector: (sel) => ({ replaceWith: (el) => { ctx.replaced.push([sel, el]); } }) },
    navigated: [], replaced: [], paneDrawn: 0,
  });
  vm.runInContext(`${completed}\n${where}\n`
    + 'var scopePhaseList = null; var nowDetailWorkerCards = []; var whereShownPhases = new Set(); var whereDrawnKey = "";\n'
    + ['whereWorkers', 'togglePhaseRow', 'buildWhereWorkers', 'buildWhereRow', 'makePhaseSquare'].map(fn).join('\n')
    + '\nglobalThis.__t = { buildWhereWorkers, togglePhaseRow, set: (k, v) => { eval(k + " = v"); }, shown: () => [...whereShownPhases], key: () => whereDrawnKey };', ctx);
});

const item = (id, bucket, type = 'task') =>
  ({ id, title: `${id} title`, rel: `${type}s/${id}.md`, status: bucket === 'done' ? 'done' : 'backlog', bucket, type });
const phase = (key, status, features, loose = [], title = `${key} title`) => {
  const all = [...features.flatMap((f) => f.children), ...loose];
  const n = (b) => all.filter((i) => i.bucket === b).length;
  return { key, title, status, rel: `phases/${key}.md`,
    tasks: { done: n('done'), in_progress: n('in_progress'), backlog: n('backlog') }, features, loose };
};
const PHASES = [
  phase('PHASE-046', 'active', [
    { ...item('FEAT-0167', 'in_progress', 'feature'), children: [item('TASK-0705', 'done'), item('TASK-0706', 'in_progress')] },
    { ...item('FEAT-0168', 'in_progress', 'feature'), children: [item('TASK-0710', 'done'), item('TASK-0711', 'in_progress'), item('TASK-0712', 'backlog')] },
  ]),
  phase('PHASE-037', 'active', [], [item('ISS-0300', 'backlog', 'issue')]),
  phase('PHASE-016', 'active', [
    { ...item('FEAT-0150', 'in_progress', 'feature'), children: [item('TASK-0600', 'in_progress')] },
  ]),
  phase('unphased', null, [], [item('ISS-0301', 'backlog', 'issue')]),
];
const worker = (over) => ({ key: 'main', name: 'main', colour: 'main', main: true, done: false,
  phase: 'PHASE-046', on: 'TASK-0711', squares: [], ...over });
const WORKERS = [
  worker({}),
  worker({ key: 'a1', name: 'planner', colour: 'planner', main: false, phase: 'PHASE-016', on: 'FEAT-0150' }),
  worker({ key: 'a2', name: 'Explore', colour: 'explore', main: false, done: true, phase: 'PHASE-037', on: 'ISS-0300' }),
];

function draw(phases = PHASES, workers = WORKERS, shown = []) {
  ctx.navigated.length = 0;
  ctx.__t.set('scopePhaseList', phases);
  ctx.__t.set('nowDetailWorkerCards', workers);
  ctx.__t.set('whereShownPhases', new Set(shown));
  return ctx.__t.buildWhereWorkers();
}
const ringed = (row) => row.find('ov-phase-sq').filter((s) => s.className.includes('wk-own'));

test('one row per phase a worker is on, in order, with its ID, title, squares and count', () => {
  const rows = ww.whereRows(PHASES, WORKERS, new Set());
  // A finished agent is on nothing, so PHASE-037 has no row; `unphased` is a
  // bucket, not a phase.
  assert.deepEqual(rows.map((r) => r.id), ['PHASE-046', 'PHASE-016']);
  assert.deepEqual(rows[0].squares.map((s) => [s.item.id, s.feature]), [
    ['FEAT-0167', true], ['TASK-0705', false], ['TASK-0706', false],
    ['FEAT-0168', true], ['TASK-0710', false], ['TASK-0711', false], ['TASK-0712', false],
  ]);
  assert.deepEqual([rows[0].done, rows[0].total], [2, 5]);

  const wrap = draw();
  assert.equal(wrap.find('nd-heading')[0].children[0].textContent, 'Where the workers are');
  const drawn = wrap.find('ww-row');
  assert.equal(drawn.length, 2);
  const id = drawn[0].find('ww-id')[0];
  assert.equal(id.textContent, 'PHASE-046');
  assert.equal(id.dataset.type, 'phase');
  assert.match(id.className, /\bov-typed\b/);
  assert.equal(drawn[0].find('ww-title')[0].textContent, 'PHASE-046 title');
  assert.equal(drawn[0].find('ov-phase-sq').length, 7);
  assert.equal(drawn[0].find('ww-count')[0].textContent, '2/5');
  id.listeners.click[0]();
  assert.deepEqual(ctx.navigated, ['~overview/PHASE-046']);
  assert.equal(draw(PHASES, []).find('ww-none')[0].textContent, 'No worker is on a phase.');
});

test("each worker's ring sits on the note it is on, in its colour, and only there", () => {
  const drawn = draw().find('ww-row');
  const main = ringed(drawn[0]);
  assert.equal(main.length, 1, 'main has more than one ring, or none');
  assert.match(main[0].title, /^TASK-0711 /);
  assert.equal(main[0].dataset.colour, 'main');
  assert.match(main[0].title, /\nmain is on this note$/);
  const planner = ringed(drawn[1]);
  assert.equal(planner.length, 1);
  assert.match(planner[0].className, /\bis-feature\b/);
  assert.equal(planner[0].dataset.colour, 'planner');
  // Two workers on one note: one ring, the first worker's colour, both named.
  const two = [worker({}), worker({ key: 'a1', name: 'planner', colour: 'planner', main: false })];
  const sq = ringed(draw(PHASES, two).find('ww-row')[0]);
  assert.equal(sq.length, 1);
  assert.equal(sq[0].dataset.colour, 'main');
  assert.match(sq[0].title, /main is on this note\nplanner is on this note$/);
  assert.match(css, /\.ww-squares \.ov-phase-sq\.wk-own::before \{[^}]*border: 1\.5px solid var\(--wc\)/);
});

test('a click on a phase in the left pane adds its row, and a second takes it away unless a worker is on it', () => {
  assert.deepEqual(ww.whereRows(PHASES, WORKERS, new Set(['PHASE-037'])).map((r) => r.id),
    ['PHASE-046', 'PHASE-037', 'PHASE-016'], 'a clicked phase is not drawn in the payload order');
  assert.deepEqual(ww.whereRows(PHASES, WORKERS, new Set(['PHASE-037']))[1].squares.map((s) => s.item.id), ['ISS-0300'],
    "a phase's notes outside any feature are not squares");
  assert.deepEqual([...ww.toggleShownPhase(new Set(), 'PHASE-037', false)], ['PHASE-037']);
  assert.deepEqual([...ww.toggleShownPhase(new Set(['PHASE-037']), 'PHASE-037', false)], []);
  assert.deepEqual([...ww.toggleShownPhase(new Set(['PHASE-046']), 'PHASE-046', true)], ['PHASE-046'],
    'a second click took away the row of a phase a worker is on');

  draw();
  ctx.replaced.length = 0; ctx.paneDrawn = 0;
  ctx.__t.togglePhaseRow('PHASE-037');
  assert.deepEqual([...ctx.__t.shown()], ['PHASE-037']);
  assert.equal(ctx.replaced.length, 1, 'the section was not redrawn');
  assert.equal(ctx.replaced[0][0], '.ww-section');
  assert.deepEqual(ctx.replaced[0][1].find('ww-id').map((e) => e.textContent), ['PHASE-046', 'PHASE-037', 'PHASE-016']);
  assert.equal(ctx.paneDrawn, 1, 'the left pane was not redrawn to mark the phase');
  ctx.__t.togglePhaseRow('PHASE-037');
  assert.deepEqual([...ctx.__t.shown()], []);
  ctx.__t.togglePhaseRow('PHASE-046');
  ctx.__t.togglePhaseRow('PHASE-046');
  assert.deepEqual([...ctx.__t.shown()], ['PHASE-046'], "main's phase was taken away by a second click");
});

test('a project with no phase notes shows the workers\' notes as squares, with no phase row', () => {
  const squares = [item('TASK-0001', 'done'), item('TASK-0002', 'in_progress'), item('TASK-0003', 'backlog')];
  const workers = [
    worker({ phase: '', on: 'TASK-0002', squares }),
    worker({ key: 'a1', name: 'planner', colour: 'planner', main: false, phase: '', on: 'TASK-0003', squares }),
  ];
  const rows = ww.whereRows([phase('unphased', null, [], squares)], workers, new Set());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, '');
  assert.deepEqual(rows[0].squares.map((s) => s.item.id), ['TASK-0001', 'TASK-0002', 'TASK-0003'], 'a note was drawn twice');
  assert.deepEqual([rows[0].done, rows[0].total], [1, 3]);
  const drawn = draw([], workers).find('ww-row')[0];
  assert.match(drawn.className, /\bis-unphased\b/);
  assert.equal(drawn.find('ww-id').length, 0, 'a phase-less project drew a phase ID');
  assert.equal(drawn.find('ww-title').length, 0);
  assert.deepEqual(ringed(drawn).map((s) => s.dataset.colour), ['main', 'planner']);
  assert.deepEqual(ww.whereRows([], [], new Set()), []);
  const empty = draw([phase('unphased', null, [], squares)], []);
  assert.equal(empty.find('ww-none')[0].textContent, 'No worker is on a note.', 'a phase-less project was told about phases');
  assert.equal(empty.find('ww-hint')[0].textContent, "the workers' notes · this project has no phases");
  assert.match(draw().find('ww-hint')[0].textContent, /click a phase on the left/);
});

test('the section follows Now, in detail and redraws when a square or a ring changes', () => {
  const body = renderer.slice(renderer.indexOf('function renderProjectOverview('));
  assert.match(body.slice(0, 2000), /docView\.replaceChildren\(buildVerificationOwed\(\), buildNowDetail\(\), buildWhereWorkers\(\), buildSinceLastPush\(\)\);/);
  const refresh = renderer.slice(renderer.indexOf('function refreshNowDetail('));
  assert.match(refresh.slice(0, 800), /whereKey\(whereRows\(scopePhaseList, whereWorkers\(\), whereShownPhases\)\) !== whereDrawnKey\) \{\s+docView\.querySelector\('\.ww-section'\)\?\.replaceWith\(buildWhereWorkers\(\)\);/);
  const k = (phases, workers) => ww.whereKey(ww.whereRows(phases, workers, new Set()));
  assert.equal(k(PHASES, WORKERS), k(PHASES, WORKERS.map((w) => ({ ...w }))));
  assert.notEqual(k(PHASES, WORKERS), k(PHASES, [worker({ on: 'TASK-0712' }), WORKERS[1]]), 'a ring moved and the key did not');
  const moved = structuredClone(PHASES);
  moved[0].features[1].children[1].bucket = 'done';
  assert.notEqual(k(PHASES, WORKERS), k(moved, WORKERS), 'a square changed and the key did not');
  draw();
  assert.equal(ctx.__t.key(), k(PHASES, WORKERS));
});

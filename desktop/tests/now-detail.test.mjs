// The overview's centre opens on Now, in detail (FEAT-0168 / TASK-0710).
//
// Runs the built now-detail.js and worker-cards.js the way the renderer loads
// them, and the built `buildNowDetail` with its helpers against a DOM just big
// enough for them. Each test fails when one promise breaks:
//
// - one card per worker that is on a note; a finished agent and a worker on
//   no note have none;
// - a card heads with the worker's dot and name and the note's typed ID, then
//   the note's title, then its feature's tasks as a checklist, square, ID and
//   title, the worker's own item ringed;
// - while a permission prompt is held, the own item's row says so in red, or
//   the title line does when no row is the worker's own;
// - the six counters, the focus card, the phase section, the Now board and the
//   History tile are gone from the overview, with their styles;
// - the cards sit side by side when two fit and stack at a narrow centre;
// - the section redraws when a worker moves, not on the clock;
// - a worker on an issue that waits on your check says so under the title
//   (TASK-0809).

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

let nd;
let ctx;
let renderer;
let css;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  const workers = await fs.readFile(path.join(dist, 'worker-cards.js'), 'utf-8');
  const nowDetail = await fs.readFile(path.join(dist, 'now-detail.js'), 'utf-8');
  nd = new Function(`${workers}\n${nowDetail}\nreturn { nowDetailCards, nowDetailCount, nowDetailKey, workerCards };`)();
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    setNavMode: () => {},
    navigated: [],
  });
  vm.runInContext(`${completed}\n${workers}\n${nowDetail}\n`
    + 'var nowDetailWorkerCards = []; var nowDetailDrawnKey = "";\n'
    + ['buildNowDetail', 'buildNowDetailCard', 'buildWorkerSquare', 'makePhaseSquare'].map(fn).join('\n')
    + '\nglobalThis.__t = { buildNowDetail, set: (k, v) => { eval(k + " = v"); }, key: () => nowDetailDrawnKey };', ctx);
});

const sq = (id, bucket, title = `${id} title`) =>
  ({ id, title, rel: `tasks/${id}.md`, status: bucket === 'done' ? 'done' : 'backlog', bucket, type: 'task' });
const card = (over) => ({
  key: 'main', name: 'main', colour: 'main', main: true, done: false, model: '', pct: null, ringTitle: '',
  cost: '', costTitle: '', cache: null, doing: '', doingTitle: '', held: false,
  squares: [sq('TASK-0701', 'done'), sq('TASK-0702', 'done'), sq('TASK-0703', 'in_progress'), sq('TASK-0704', 'backlog')],
  on: 'TASK-0703', onType: 'task', onTitle: 'A note read through a shell command', onRel: 'tasks/TASK-0703.md',
  phase: 'PHASE-046', notes: [], note: null, ...over,
});
const CARDS = [
  card({}),
  card({ key: 'a1', name: 'planner', colour: 'planner', main: false, held: true,
    squares: [sq('TASK-0694', 'done'), sq('TASK-0695', 'backlog')],
    on: 'FEAT-0164', onType: 'feature', onTitle: 'The overview leads with the phase', onRel: 'features/FEAT-0164.md' }),
  card({ key: 'a2', name: 'Explore', colour: 'explore', main: false, done: true }),
  card({ key: 'a3', name: 'independent-reviewer', colour: 'reviewer', main: false, on: '', squares: [] }),
];

function draw(cards = CARDS) {
  ctx.navigated.length = 0;
  ctx.__t.set('nowDetailWorkerCards', cards);
  return ctx.__t.buildNowDetail();
}

test('one card per worker on a note; a finished agent and a worker on no note have none', () => {
  const m = nd.nowDetailCards(CARDS);
  assert.deepEqual(m.map((c) => c.name), ['main', 'planner']);
  assert.deepEqual(m[0].rows.map((r) => [r.id, r.own]), [['TASK-0701', false], ['TASK-0702', false], ['TASK-0703', true], ['TASK-0704', false]]);
  assert.equal(nd.nowDetailCount(m[0]), "its feature's tasks · 2 of 4");
  assert.equal(nd.nowDetailCount({ ...m[0], total: 0 }), '');
  assert.equal(draw([]).find('nd-none')[0].textContent, 'No worker is on a note.');
});

test('a card heads with the worker and its note, then the title, then the checklist', () => {
  const wrap = draw();
  assert.equal(wrap.find('nd-heading')[0].textContent, 'Now, in detail');
  const [main] = wrap.find('nd-card');
  assert.equal(main.dataset.colour, 'main');
  const head = main.find('nd-head')[0];
  assert.equal(head.find('nd-dot')[0].dataset.colour, 'main');
  assert.equal(head.find('nd-name')[0].textContent, 'main');
  const on = head.find('nd-on')[0];
  assert.equal(on.textContent, 'TASK-0703');
  assert.ok(on.className.includes('ov-typed') && on.dataset.type === 'task', 'the note ID is not in its type colour');
  assert.equal(head.find('nd-count')[0].textContent, "its feature's tasks · 2 of 4");
  const title = main.find('nd-title')[0];
  assert.equal(title.text(), 'A note read through a shell command');
  title.listeners.click[0]();
  assert.deepEqual(ctx.navigated, ['tasks/TASK-0703.md']);
  const rows = main.find('nd-row');
  assert.equal(rows.length, 4);
  const [square, id, rt] = rows[2].children;
  assert.ok(square.className.includes('ov-phase-sq'), 'the row has no square');
  assert.ok(square.classList.contains('wk-own'), 'the own item is not ringed');
  assert.match(square.title, /main is on this note/);
  assert.ok(rows[2].className.includes('is-own'));
  assert.equal(rows.filter((r) => r.className.includes('is-own')).length, 1, 'more than one row is ringed');
  assert.equal(id.textContent, 'TASK-0703');
  assert.equal(id.dataset.type, 'task');
  assert.equal(rt.text(), 'TASK-0703 title');
  assert.equal(rows[0].children[0].dataset.bucket, 'done');
  rows[3].listeners.click[0]();
  assert.deepEqual(ctx.navigated, ['tasks/TASK-0703.md', 'tasks/TASK-0704.md']);
  // No ID here is drawn in link blue.
  assert.equal(wrap.all().filter((c) => /\b(nav-link|accent-link|wikilink)\b/.test(c.className)).length, 0);
});

test('a held prompt is said in red on the own item, or on the title when no row is its own', () => {
  const held = nd.nowDetailCards([card({ held: true })])[0];
  assert.deepEqual(held.rows.map((r) => r.held), [false, false, true, false]);
  assert.equal(held.heldOnTitle, false);
  const row = draw([card({ held: true })]).find('nd-row')[2];
  assert.ok(row.className.includes('is-held'));
  assert.equal(row.find('nd-held')[0].textContent, ' · waiting for your permission');
  // The planner is on its feature, which is not among the rows.
  const planner = draw().find('nd-card')[1];
  assert.equal(planner.find('nd-title')[0].find('nd-held')[0].textContent, ' · waiting for your permission');
  assert.equal(planner.find('nd-row').filter((r) => r.className.includes('is-held')).length, 0);
  // Not held: nothing in red.
  assert.equal(draw([card({})]).find('nd-held').length, 0);
});

test('the counters, the focus card, the phase section, the Now board and the History tile are gone', () => {
  for (const gone of ['function buildFocusBand(', 'function buildStatTiles(', 'function buildStatTile(',
    'function buildPhaseSection(', 'function buildNowBoard(', 'async function fillNowBoard(', 'function buildHistoryTile(']) {
    assert.ok(!renderer.includes(gone), `${gone} is back`);
  }
  const start = renderer.indexOf('function renderProjectOverview(');
  const body = renderer.slice(start, renderer.indexOf('\n}\n', start));
  assert.match(body, /docView\.replaceChildren\(buildVerificationOwed\(\), buildNowDetail\(\), buildWhereWorkers\(\), buildSinceLastPush\(\)\);/);
  for (const style of ['.ov-stat', '.ov-focus', '.now-board', '.now-card-item']) {
    assert.ok(!css.includes(style), `${style} is still styled`);
  }
  // The digest moved to the History page (Edwin, FEAT-0168 open question 1;
  // TASK-0721), so nothing sits above the three sections.
  assert.ok(!body.includes('mountDigestBand'), 'the overview draws the Since you looked digest again');
});

test('the cards sit side by side when two fit and stack at a narrow centre', () => {
  const grid = css.match(/\.nd-cards \{[^}]*\}/)?.[0] ?? '';
  // `auto-fit`, so one card fills the width and two share it (TASK-0722).
  const m = grid.match(/repeat\(auto-fit, minmax\((\d+)px, 1fr\)\); gap: (\d+)px/);
  assert.ok(m, 'the cards are not a wrapping grid');
  const [min, gap] = [Number(m[1]), Number(m[2])];
  assert.ok(2 * min + gap > 430, 'two cards fit in a 430px centre, so they never stack');
  assert.ok(2 * min + gap <= 760, 'two cards do not fit in a 760px centre');
  assert.match(css, /\.nd-row \.ov-phase-sq\.wk-own::before(?:,\n[^{]*)? \{[^}]*border: 1\.5px solid var\(--wc\)/);
  assert.match(css, /\.nd-held \{[^}]*color: var\(--severity-critical\)/);
});

test('the section redraws when a worker moves, and not on the clock', async () => {
  draw();
  const drawn = ctx.__t.key();
  assert.equal(nd.nowDetailKey(nd.nowDetailCards(CARDS)), drawn);
  assert.equal(nd.nowDetailKey(nd.nowDetailCards(CARDS.map((c) => ({ ...c, doing: 'Reading for 3 min' })))), drawn,
    'a clock tick would redraw the section');
  const moved = CARDS.map((c, n) => (n === 0 ? { ...c, on: 'TASK-0704' } : c));
  assert.notEqual(nd.nowDetailKey(nd.nowDetailCards(moved)), drawn);
  const heldNow = CARDS.map((c, n) => (n === 0 ? { ...c, held: true } : c));
  assert.notEqual(nd.nowDetailKey(nd.nowDetailCards(heldNow)), drawn);
  const start = renderer.indexOf('function drawWorkerCards(');
  assert.match(renderer.slice(start, renderer.indexOf('\n}\n', start)), /refreshNowDetail\(cards\);/);
  const html = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
  const at = html.indexOf('<script src="./now-detail.js">');
  assert.ok(at > html.indexOf('<script src="./worker-cards.js">') && at < html.indexOf('<script src="./renderer.js">'));
});

test('each card carries the title and path of the note its worker is on', () => {
  const session = {
    live: true, agent: 'claude', session_id: 's',
    on: { id: 'TASK-0001', type: 'task', phase: 'PHASE-046', title: 'First', rel: 'tasks/TASK-0001.md' },
    agents: [], agents_done: [],
  };
  const [main] = nd.workerCards(session, [], null, Date.parse('2026-10-27T10:05:00Z'));
  assert.deepEqual([main.onType, main.onTitle, main.onRel], ['task', 'First', 'tasks/TASK-0001.md']);
});

test('a card whose note is an issue that waits on your check says so under the title', () => {
  const issue = card({ on: 'ISS-0364', onType: 'issue', onTitle: 'Forgotten trainer', onRel: 'issues/ISS-0364.md',
    squares: [], check: 'Relaunch: the trainer is still set up.' });
  assert.equal(nd.nowDetailCards([issue])[0].check, 'Relaunch: the trainer is still set up.');
  const [el] = draw([issue]).find('nd-card');
  const line = el.find('nd-check');
  assert.equal(line.length, 1);
  assert.equal(line[0].textContent, 'ISS-0364 waits on your check');
  assert.equal(line[0].title, 'The check: Relaunch: the trainer is still set up.');
  assert.equal(el.children.indexOf(line[0]), el.children.indexOf(el.find('nd-title')[0]) + 1, 'not under the title');
  assert.equal(draw([card({ check: '' })]).find('nd-check').length, 0, 'a note that waits on nothing draws no line');
});

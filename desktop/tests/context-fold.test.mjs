// A context card's finished rows fold into one line (FEAT-0166 / TASK-0708).
//
// Runs the built `renderContextGroup` with the helpers it calls, against a DOM
// just big enough for them, and reads the built stylesheet. Each test fails
// when one promise breaks: a mixed card folds its finished rows into
// "▸ N done" with one overview square each; the line opens them in place;
// hovering a square names its row; a card with every row finished stays
// closed and one with none finished is unchanged; and no row is ever lost.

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
    this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {}; this.open = false;
    const el = this;
    this.classList = {
      add: (n) => { el.className = `${el.className} ${n}`.trim(); },
      contains: (n) => el.className.split(/\s+/).includes(n),
    };
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  setAttribute(k, v) { this.attributes[k] = v; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  /** Every element under this one, depth first. */
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
}

let ctx;
let css;
before(async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    setNavMode: () => {}, navigateTo: () => Promise.resolve(),
    // A row as the nav draws it; only its identity matters here.
    navItem: (item) => { const li = new FakeEl('li'); li.className = 'nav-row'; li.dataset.id = item.id; return li; },
  });
  vm.runInContext(`${completed}\nconst CONTEXT_GROUP_FOLD_LIMIT = 12;\n`
    + ['renderContextGroup', 'buildContextFold', 'contextSquareItem', 'makePhaseSquare', 'pluralizeType'].map(fn).join('\n')
    + '\nglobalThis.__t = { renderContextGroup, contextCardFold };', ctx);
});

const row = (id, status, square) => ({ id, title: `${id} title`, status, url: `/docs/x/${id}.md`, type: 'task', square });
const DONE = { bucket: 'done', state: 'delivered', attn: false };
const DROPPED = { bucket: 'done', state: 'dropped', attn: false };
const DOING = { bucket: 'in_progress', state: 'doing', attn: false };
const MIXED = [row('TASK-0001', 'done', DONE), row('TASK-0002', 'doing', DOING), row('TASK-0003', 'cancelled', DROPPED), row('TASK-0004', 'done', DONE)];

/** The ids of the rows a card draws, open ones and folded ones. */
const rowIds = (card) => card.find('nav-row').map((li) => li.dataset.id);

test('a card that mixes open and finished rows folds the finished ones into one line', () => {
  const card = ctx.__t.renderContextGroup({ type: 'task', items: MIXED });
  assert.equal(card.open, true, 'a card with open work opens');
  const [fold] = card.find('ctx-fold');
  assert.ok(fold, 'no fold');
  assert.equal(fold.tag, 'details');
  assert.equal(fold.open, false, 'the fold starts closed');
  assert.equal(card.children.at(-1), fold, 'the fold is at the card\'s foot');
  const [head] = fold.find('ctx-fold-head');
  assert.equal(head.tag, 'summary');
  assert.equal(head.find('ctx-fold-label')[0].textContent, '3 done');
  assert.equal(head.find('ov-chev').length, 1, 'the line has the ▸ the cards use');
  // The open row is above the fold, the finished ones inside it.
  const above = card.children.find((c) => c.tag === 'ul');
  assert.deepEqual(above.children.map((li) => li.dataset.id), ['TASK-0002']);
  assert.deepEqual(rowIds(fold), ['TASK-0001', 'TASK-0003', 'TASK-0004']);
  // The squares are on the fold's line, never in front of a row.
  for (const li of card.find('nav-row')) assert.equal(li.find('ov-phase-sq').length, 0);
  assert.equal(card.find('ov-phase-sq').length, head.find('ov-phase-sq').length);
});

test('each folded row has the overview\'s square, which names its row on hover', () => {
  const card = ctx.__t.renderContextGroup({ type: 'task', items: MIXED });
  const squares = card.find('ctx-fold')[0].find('ov-phase-sq');
  assert.equal(squares.length, 3);
  assert.deepEqual(squares.map((sq) => [sq.dataset.type, sq.dataset.bucket, sq.dataset.state]),
    [['task', 'done', 'delivered'], ['task', 'done', 'dropped'], ['task', 'done', 'delivered']]);
  assert.equal(squares[0].title, 'TASK-0001 TASK-0001 title (done)');
  assert.match(squares[1].title, /^TASK-0003 TASK-0003 title \(cancelled\) — resolved, nothing delivered$/);
  assert.ok(squares.every((sq) => !sq.className.includes('is-feature')), 'a fold square is the small one');
  // A square has no click of its own: a click on the line opens the rows.
  assert.ok(squares.every((sq) => !sq.listeners.click), 'a square took the click');
  assert.match(css, /\.ctx-fold\[open\] > \.ctx-fold-head \.ov-chev::before \{ transform: rotate\(90deg\); \}/);
});

test('a card with every row finished stays closed and one with none finished is unchanged', () => {
  const settled = ctx.__t.renderContextGroup({ type: 'task', items: [row('TASK-0001', 'done', DONE), row('TASK-0003', 'cancelled', DROPPED)] });
  assert.equal(settled.open, false);
  assert.equal(settled.find('ctx-fold').length, 0);
  assert.deepEqual(rowIds(settled), ['TASK-0001', 'TASK-0003']);
  const open = ctx.__t.renderContextGroup({ type: 'task', items: [row('TASK-0002', 'doing', DOING), row('TASK-0005', 'backlog', { bucket: 'backlog', state: null })] });
  assert.equal(open.open, true);
  assert.equal(open.find('ctx-fold').length, 0);
  assert.deepEqual(rowIds(open), ['TASK-0002', 'TASK-0005']);
});

test('no row is ever lost, however the card is split', () => {
  for (const items of [MIXED, MIXED.slice(0, 2), MIXED.slice(1, 3), [MIXED[1]], [MIXED[0]], []]) {
    const split = ctx.__t.contextCardFold(items);
    if (split) assert.equal(split.open.length + split.finished.length, items.length);
    const card = ctx.__t.renderContextGroup({ type: 'task', items });
    if (!items.length) { assert.equal(card, null); continue; }
    assert.deepEqual(rowIds(card).sort(), items.map((r) => r.id).sort());
  }
  // A long mixed card still folds its open rows on length, and keeps the rest.
  const many = [...Array.from({ length: 14 }, (_, i) => row(`TASK-1${String(i).padStart(3, '0')}`, 'doing', DOING)), ...MIXED];
  const card = ctx.__t.renderContextGroup({ type: 'task', items: many });
  const more = card.find('nav-more-btn')[0];
  assert.equal(more.textContent, '… 3 more');
  assert.equal(rowIds(card).length, 12 + 3);
  more.listeners.click[0]({ stopPropagation() {} });
  assert.deepEqual(rowIds(card).sort(), many.map((r) => r.id).sort());
});

test('a sidecar that sends no square draws a finished row done', () => {
  const card = ctx.__t.renderContextGroup({ type: 'task', items: [row('TASK-0001', 'done'), row('TASK-0002', 'doing')] });
  const [sq] = card.find('ctx-fold')[0].find('ov-phase-sq');
  assert.deepEqual([sq.dataset.bucket, sq.dataset.state], ['done', 'delivered']);
});

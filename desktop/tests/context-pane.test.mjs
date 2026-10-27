// The right pane shows one note's context on every page (FEAT-0166 / TASK-0702).
//
// Runs the built context-pane.js the way the renderer loads it, a plain script
// defining globals, and reads the built renderer.js and renderer.css for what
// the pane draws and no longer draws. Each test fails when one promise breaks:
// a note page's first line says "the open note"; the overview shows main's
// note; a worker's own note can be selected; the record column is gone; the
// first line's ID is in its type's colour; the context scrolls and fades; and
// no context row has a square or mark in front of it.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let cp;
let html;
let renderer;
let css;
before(async () => {
  const src = await fs.readFile(path.join(dist, 'context-pane.js'), 'utf-8');   // fail loudly rather than skip
  const ctx = vm.createContext({});
  vm.runInContext(`${src}\n;globalThis.__cp = { contextNoteForRoute, contextTarget, contextHead, contextTypeForId };`, ctx);
  const plain = (fn) => (...a) => JSON.parse(JSON.stringify(fn(...a)) ?? 'null');
  cp = Object.fromEntries(Object.entries(ctx.__cp).map(([k, fn]) => [k, plain(fn)]));
  html = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
});

const item = (id, type = 'task', title = `${id} title`) => ({ id, title, status: 'doing', type, rel: `x/${id}.md` });
const nowOn = (it, source = 'prompt') => ({ source, item: it, parent: null, phase: null, is_focus: true, focus: null });
/** The body of one top-level function in the built renderer. */
const fnBody = (name) => {
  const start = renderer.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} is not in renderer.js`);
  const end = renderer.indexOf('\n}\n', start);
  return renderer.slice(start, end);
};

test('a page with a note open shows that note, and its first line says "the open note"', () => {
  const now = nowOn(item('TASK-0702'));
  const t = cp.contextTarget('features/x/FEAT-0166-Thing.md', null, now);
  assert.deepEqual(t, { ask: 'features/x/FEAT-0166-Thing.md', worker: null });
  const head = cp.contextHead(t, { id: 'FEAT-0166', title: 'The right pane' }, now);
  assert.deepEqual(head, { dot: null, id: 'FEAT-0166', title: 'The right pane', type: 'feature', label: 'the open note' },
    'no dot: the open note is not main\'s Now item');
  const mains = cp.contextHead(cp.contextTarget('x/TASK-0702.md', null, now), { id: 'TASK-0702', title: 'T' }, now);
  assert.equal(mains.dot, 'main', 'main\'s dot when the open note is main\'s Now item');
  assert.equal(mains.label, 'the open note');
});

test('a virtual page about one note shows that note; any other page shows main\'s', () => {
  assert.equal(cp.contextNoteForRoute('~overview/PHASE-045'), 'PHASE-045');
  assert.equal(cp.contextNoteForRoute('~tests/TST-0102/run'), 'TST-0102');
  assert.equal(cp.contextNoteForRoute('~release/REL-0001/feat-0086'), 'FEAT-0086');
  assert.equal(cp.contextNoteForRoute('~design/DES-0017'), 'DES-0017');
  for (const route of ['~overview', '~release/next', '~checks/tier/2', '~agents', '~history',
    '~session/30d3eab5-4271-4163-ad1d-195560898325', '~root/README.md', '', null]) {
    assert.equal(cp.contextNoteForRoute(route), null, `${route} is about no one note`);
  }
});

test('the overview shows main\'s note, with "main\'s note" on its first line', () => {
  const now = nowOn(item('TASK-0702'));
  const t = cp.contextTarget('~overview', null, now);
  assert.deepEqual(t, { ask: 'x/TASK-0702.md', worker: 'main' });
  const head = cp.contextHead(t, { id: 'TASK-0702', title: 'The right pane shows one note' }, now);
  assert.deepEqual(head, { dot: 'main', id: 'TASK-0702', title: 'The right pane shows one note', type: 'task', label: 'main\'s note' });
  // The same on every page with no note open.
  assert.deepEqual(cp.contextTarget('~release/next', null, now), t);
});

test('with no live session main\'s note is the focus item the sidecar names', () => {
  // `now_payload` falls back to the focus item (TASK-0691,
  // test_with_no_write_the_focus_item_is_the_now_item); the pane asks for it.
  const now = nowOn(item('FEAT-0166', 'feature'), 'focus');
  const t = cp.contextTarget('~overview', null, now);
  assert.equal(t.ask, 'x/FEAT-0166.md');
  assert.equal(cp.contextHead(t, { id: 'FEAT-0166', title: 'F' }, now).label, 'main\'s note');
  assert.equal(cp.contextTarget('~overview', null, null), null, 'nothing to show without a Now item');
});

test('the pane accepts a selected worker\'s note, and an agent with none falls back to main\'s', () => {
  const now = nowOn(item('TASK-0702'));
  const sel = { worker: 'planner', note: { id: 'FEAT-0164', rel: 'f/FEAT-0164.md' } };
  const t = cp.contextTarget('~overview', sel, now);
  assert.deepEqual(t, { ask: 'f/FEAT-0164.md', worker: 'planner' });
  const head = cp.contextHead(t, { id: 'FEAT-0164', title: 'The overview leads' }, now);
  assert.equal(head.dot, 'planner');
  assert.equal(head.label, 'planner\'s note');
  assert.deepEqual(cp.contextTarget('~overview', { worker: 'planner', note: null }, now),
    { ask: 'x/TASK-0702.md', worker: 'main' });
  // A note page ignores the selection: the open note is the open note.
  assert.equal(cp.contextTarget('a/ISS-0001.md', sel, now).worker, null);
  // And the renderer's loader reads the selection TASK-0703 will set.
  assert.match(fnBody('loadContextPane'), /contextTarget\(route, contextSelection,/);
});

test('the record column is gone from the overview\'s right pane', () => {
  for (const gone of ['fillRecordColumn', 'renderOverviewRightPane', 'buildScopedTransientCards',
    'fillReviewedCard', 'fillUnreleasedCard', 'fillAcceptanceDebtCard', 'fillScopedContext',
    'fillVerificationHealth', 'fillRuntimeFreshness']) {
    assert.ok(!renderer.includes(`function ${gone}(`), `${gone} is still in renderer.js`);
  }
  // Acceptance debt is a section of the Tests page since TASK-0718, so the
  // heading may exist; the record card may not.
  assert.ok(!renderer.includes("buildRecordCard('Acceptance debt'") && !renderer.includes("buildRecordCard('Unreleased'"),
    'a record card heading survived');
  assert.ok(!fnBody('renderOverviewPage').includes('AcceptanceDebt'), 'the overview draws acceptance debt again');
  const overview = fnBody('renderOverviewPage');
  assert.match(overview, /loadContextPane\(scope \? `~overview\/\$\{scope\}` : '~overview'\)/);
});

test('every page reaches the one loader, and no page clears the pane on its own', () => {
  assert.match(fnBody('commitVirtualPage'), /loadContextPane\(rel\)/);
  for (const page of ['renderDesignPage', 'renderReviewPage', 'renderReleasePage',
    'renderReleaseItemPage', 'renderChecksPage', 'renderTestRunPage']) {
    assert.ok(!fnBody(page).includes('rightPaneContent.replaceChildren()'), `${page} still clears the pane`);
  }
  assert.ok(!renderer.includes('function loadRightPane('), 'the old note-only loader survived');
  assert.ok(html.indexOf('<script src="./context-pane.js">') > 0
    && html.indexOf('<script src="./context-pane.js">') < html.indexOf('<script src="./renderer.js">'),
    'context-pane.js loads before renderer.js');
});

test('the first line\'s ID is in its type\'s colour, never link blue', () => {
  const head = fnBody('buildContextHead');
  assert.match(head, /'nav-id mono ov-typed ctx-who-id'/);
  assert.match(head, /dataset\.type = head\.type/);
  assert.ok(!/accent-link|is-link-blue/.test(head));
  assert.equal(cp.contextTypeForId('PHASE-045'), 'phase', 'a phase is a phase, not a plan');
  assert.equal(cp.contextTypeForId('ISS-0001'), 'issue');
  assert.equal(cp.contextTypeForId('ADR-0045'), 'adr');
  // The server's type wins when the note is main's Now item.
  const now = nowOn(item('PHASE-045', 'phase'));
  assert.equal(cp.contextHead({ ask: 'x', worker: 'main' }, { id: 'PHASE-045' }, now).type, 'phase');
  for (const type of ['task', 'feature', 'issue', 'test', 'phase', 'adr', 'requirement']) {
    assert.match(css, new RegExp(`\\.ov-typed\\[data-type="${type}"\\]`), `no type colour for ${type}`);
  }
});

test('the context scrolls on its own and its bottom edge fades', () => {
  const at = css.indexOf('\n.right-pane-content {');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.match(rule, /overflow-y: auto/);
  assert.match(rule, /mask-image: linear-gradient\(to bottom, #000 calc\(100% - 24px\), transparent\)/);
});

test('no context row has a square or any other mark in front of it', () => {
  // Rows are the navigator's own `navItem` rows (TASK-0099), unchanged; the
  // first line is the only new element, and its dot names a worker.
  for (const name of ['renderContextSection', 'buildContextHead']) {
    const body = fnBody(name);
    assert.ok(!/\bsq\b|square|ctx-sq|ctx-mark/.test(body), `${name} draws a mark`);
  }
  // TASK-0708: a mixed card's finished rows fold into a line of squares at
  // its foot. Those squares are on the fold's own line, never in front of a
  // row, so this checks the drawing calls rather than the comment's words;
  // context-fold.test.mjs checks the drawn rows hold no square.
  const group = fnBody('renderContextGroup');
  assert.ok(!/makePhaseSquare|\bsq\b|ctx-sq|ctx-mark/.test(group), 'renderContextGroup draws a mark');
  assert.match(group, /ul\.appendChild\(navItem\(enriched\)\)/);
  const fold = fnBody('buildContextFold');
  assert.match(fold, /squares\.appendChild\(makePhaseSquare\(/);
  assert.match(fold, /ul\.appendChild\(navItem\(\{ \.\.\.row,/, 'a folded row is the navigator\'s row, unchanged');
});

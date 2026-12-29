// One card per worker in the right pane, below the context (FEAT-0167 /
// TASK-0703).
//
// Runs the built worker-cards.js the way the renderer loads it, a plain
// script defining globals, and reads the built renderer.js, renderer.css and
// index.html for how the cards are drawn and that the band is gone. Each test
// fails when one promise breaks: the order of the cards; what each of their
// lines says; a held permission prompt turning a card red; a click switching
// the context; one colour per worker; and no band above the terminal; and a
// worker on an issue that waits on your check saying so (TASK-0809).

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let wk;
let cp;
let html;
let renderer;
let css;
before(async () => {
  const src = await fs.readFile(path.join(dist, 'worker-cards.js'), 'utf-8');   // fail loudly rather than skip
  const cpSrc = await fs.readFile(path.join(dist, 'context-pane.js'), 'utf-8');
  const ctx = vm.createContext({});
  vm.runInContext(`${src}\n${cpSrc}\n;globalThis.__wk = { workerCards, workerColours, modelName, callText, durationText, nextWorkerCard, workerCardsSidecarTooOld, contextTarget, workerCheckLine, workerShareLine };`, ctx);
  const plain = (fn) => (...a) => JSON.parse(JSON.stringify(fn(...a)) ?? 'null');
  const all = Object.fromEntries(Object.entries(ctx.__wk).map(([k, fn]) => [k, k === 'workerColours'
    ? (...a) => Object.fromEntries(fn(...a)) : plain(fn)]));
  wk = all;
  cp = { contextTarget: all.contextTarget };
  html = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
});

const NOW = Date.parse('2026-10-27T10:00:00Z');
const ago = (s) => new Date(NOW - s * 1000).toISOString();
const ticket = (id, how, s, title = `${id} title`) => ({
  id, rel: `x/${id}.md`, first: ago(s + 60), last: ago(s), title, status: 'doing',
  [how]: { first: ago(s), last: ago(s), count: 1 },
});
const agent = (id, type, startedS, extra = {}) => ({
  id, type, description: `${type} asked to do a thing`, started: ago(startedS), tickets: [], ...extra,
});
const session = (extra = {}) => ({
  session_id: 's1', live: true, agent: 'claude', state: 'busy', model: 'claude-opus-5-5',
  cost: { used_percentage: 23.4, total_cost_usd: 44.1, context_window_size: 1000000 },
  running: { tool: 'Edit', words: '/Users/x/repo/docs/features/f/FEAT-0163-The-Strip.md', started: ago(120) },
  tickets: [ticket('FEAT-0163', 'write', 10), ticket('TASK-0701', 'write', 180), ticket('CHG-20261026-A-Note', 'create', 360), ticket('ADR-0044', 'read', 600)],
  agents: [], agents_done: [], ...extra,
});
/** The body of one top-level function in the built renderer. */
const fnBody = (name) => {
  const start = renderer.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} is not in renderer.js`);
  const end = renderer.indexOf('\n}\n', start);
  return renderer.slice(start, end);
};

test('main comes first, then the running agents in the order they started, then the ones that just finished', () => {
  const s = session({
    agents: [agent('a2', 'Explore', 30), agent('a1', 'planner', 300)],
    agents_done: [agent('a0', 'independent-reviewer', 900, { ended: ago(20) })],
  });
  const cards = wk.workerCards(s, [], null, NOW);
  assert.deepEqual(cards.map((c) => c.key), ['main', 'a1', 'a2', 'a0']);
  assert.deepEqual(cards.map((c) => c.done), [false, false, false, true]);
  assert.deepEqual(wk.workerCards({ ...s, live: false }, [], null, NOW), [], 'a session that is not live has no cards');
  assert.deepEqual(wk.workerCards(null, [], null, NOW), []);
});

test('line 1: the ring for the context, the name, the model and the cost', () => {
  const s = session({
    agents: [agent('a1', 'planner', 300, { meters: { context_tokens: 41000, context_pct: 31, cost_usd: 3.1, model: 'claude-fable-5' } }),
      agent('a2', 'Explore', 30, { meters: { context_tokens: 12000, cost_usd: 0.05, model: 'claude-haiku-5-5' } })],
  });
  const [main, planner, explore] = wk.workerCards(s, [], null, NOW);
  assert.equal(main.name, 'main');
  assert.equal(main.model, 'Opus 5.5');
  assert.equal(main.pct, 23);
  assert.equal(main.cost, '$44.10', "main's cost is the statusline's, not an estimate");
  assert.equal(planner.name, 'planner');
  assert.equal(planner.model, 'Fable 5');
  assert.equal(planner.pct, 31);
  assert.equal(planner.cost, '~$3.10', "an agent's cost is an estimate");
  assert.equal(explore.pct, null, 'no percentage off the session model');
  assert.match(explore.ringTitle, /12,000 tokens of context on Haiku 5\.5.*not known/);
  assert.equal(wk.modelName('claude-sonnet-4-5-20250929'), 'Sonnet 4.5');
  assert.equal(wk.modelName('gpt-5-codex'), 'gpt-5-codex');
});

test('line 2: what the worker does now and for how long', () => {
  const [main] = wk.workerCards(session(), [], null, NOW);
  assert.equal(main.doing, 'Editing FEAT-0163 · 2 min', "a note's file reads as its ID");
  assert.equal(wk.callText({ tool: 'Bash', words: 'pytest -q', started: ago(1) }), 'Running pytest -q');
  assert.equal(wk.callText({ tool: 'Bash', words: 'cd /Users/x/repo && npm run build', started: ago(1) }), 'Running npm run build');
  assert.equal(wk.callText({ tool: 'Write', words: '/r/docs/changes/CHG-20261027-Thing.md', started: ago(1) }), 'Writing CHG-20261027');
  assert.equal(wk.callText({ tool: 'Read', words: '/r/desktop/src/renderer/renderer.ts', started: ago(1) }), 'Reading renderer.ts');
  assert.equal(wk.callText({ tool: 'Grep', words: '', started: ago(1) }), 'Searching');
  assert.equal(wk.durationText(40_000), '40 s');
  assert.equal(wk.durationText(125 * 60_000), '2 h 5 min');
  const idle = wk.workerCards(session({ running: null, state: 'idle' }), [], null, NOW)[0];
  assert.equal(idle.doing, 'Waiting for your next prompt');
  const done = wk.workerCards(session({ agents_done: [agent('a0', 'Explore', 900, { ended: ago(30) })] }), [], null, NOW)[1];
  assert.equal(done.doing, 'Done just now');
});

test('a held permission prompt makes line 2 red and outlines the card', () => {
  const s = session({ agents: [agent('a1', 'planner', 300, { running: { tool: 'Bash', words: 'ls', started: ago(5) } })] });
  const cards = wk.workerCards(s, [{ session_id: 's1', agent_id: 'a1', tool: 'Bash' }], null, NOW);
  assert.equal(cards[0].held, false, 'a prompt held for an agent is not main\'s');
  assert.equal(cards[1].held, true);
  assert.equal(cards[1].doing, 'Waiting for your permission · Bash');
  const mains = wk.workerCards(s, [{ session_id: 's1', tool: 'Edit' }], null, NOW);
  assert.equal(mains[0].doing, 'Waiting for your permission · Edit');
  assert.equal(wk.workerCards(s, [{ session_id: 'other', tool: 'Edit' }], null, NOW)[0].held, false,
    "another session's prompt is not this one's");
  assert.match(fnBody('buildWorkerCard'), /classList\.toggle\('is-held', card\.held\)/);
  assert.match(css, /\.wk-card\.is-held \{[^}]*border-color: var\(--severity-critical\)/);
  assert.match(css, /\.wk-card\.is-held \.wk-card-doing \{[^}]*color: var\(--severity-critical\)/);
  // A change to the held prompts redraws the cards.
  assert.match(fnBody('setApprovals'), /drawWorkerCards\(\)/);
});

test('line 4 names the three notes touched last', () => {
  const [main] = wk.workerCards(session(), [], null, NOW);
  assert.deepEqual(main.notes.map((n) => [n.id, n.how]),
    [['FEAT-0163', 'wrote'], ['TASK-0701', 'wrote'], ['CHG-20261026-A-Note', 'created']]);
  assert.match(main.notes[0].tip, /written 1×/);
  const card = fnBody('buildWorkerCard');
  assert.match(card, /el\.append\(head, doing, back, check, share, todo, notes\)/);
  const row = fnBody('buildWorkerNoteRow');
  assert.match(row, /navigateTo\(rel\)/, 'a row opens its note');
  assert.match(row, /relTime\(row\.last\)/, 'and says how long ago');
});

test('every note ID on a card is in its type\'s colour, never link blue', () => {
  const row = fnBody('buildWorkerNoteRow');
  assert.match(row, /'nav-id mono ov-typed wk-note-id'/);
  assert.match(row, /dataset\.type = contextTypeForId\(row\.id\)/);
  assert.match(row, /textContent = shortNoteId\(row\.id\)/);
  assert.ok(!/accent-link/.test(css.slice(css.indexOf('.wk-note {'), css.indexOf('.wk-note-age'))));
});

test('each worker has one colour: main blue, planner orange, Explore purple, the reviewer teal, others in start order', () => {
  assert.deepEqual(wk.workerColours(['main', 'planner', 'Explore', 'independent-reviewer', 'claude-code-guide', 'general-purpose', 'Explore']),
    { main: 'main', planner: 'planner', explore: 'explore', 'independent-reviewer': 'reviewer', 'claude-code-guide': 'other-1', 'general-purpose': 'other-2' });
  const cards = wk.workerCards(session({ agents: [agent('a1', 'general-purpose', 300), agent('a2', 'Explore', 200), agent('a3', 'Explore', 100)] }), [], null, NOW);
  assert.deepEqual(cards.map((c) => c.colour), ['main', 'other-1', 'explore', 'explore']);
  for (const slot of ['main', 'planner', 'explore', 'reviewer', 'other-1', 'other-2', 'other-3', 'other-4']) {
    assert.match(css, new RegExp(`\\[data-colour="${slot}"\\]\\s+\\{ --wc: var\\(--worker-${slot}\\); \\}`), `no token for ${slot}`);
  }
  assert.match(css, /\.wk-ring-fill \{ stroke: var\(--wc\); \}/, "the ring is the worker's colour");
  // The context's dot takes the same colour as the card.
  assert.match(fnBody('buildContextHead'), /dataset\.colour = workerColourFor\(head\.dot\)/);
});

test('a click on a card switches the context to that worker\'s note where no note is open', () => {
  const sel = fnBody('selectWorkerCard');
  assert.match(sel, /contextSelection = \('main' in card && card\.main\) \|\| !card\.note/);
  assert.match(sel, /\{ worker: card\.name, note: card\.note, key: card\.key \}/);
  assert.match(sel, /loadContextPane\(/);
  const draw = fnBody('drawWorkerCards');
  assert.match(draw, /const selectable = !contextNoteForRoute\(contextRoute \|\| currentRel\)/);
  // The selection the card makes is what the pane asks for on the overview.
  const s = session({ agents: [agent('a1', 'planner', 300, { tickets: [ticket('TASK-0695', 'write', 20)] })] });
  const planner = wk.workerCards(s, [], null, NOW)[1];
  assert.deepEqual(planner.note, { id: 'TASK-0695', rel: 'x/TASK-0695.md' });
  const now = { source: 'prompt', item: { id: 'TASK-0703', rel: 'x/TASK-0703.md' } };
  assert.deepEqual(cp.contextTarget('~overview', { worker: planner.name, note: planner.note, key: planner.key }, now),
    { ask: 'x/TASK-0695.md', worker: 'planner' });
  // A worker that leaves hands the context back to main.
  assert.match(draw, /: \{ worker: 'main', note: null \}/);
});

test('a finished agent fades and stays until the sidecar drops it at the next prompt', () => {
  const s = session({ agents_done: [agent('a0', 'Explore', 900, { ended: ago(20) }), agent('a1', 'planner', 900, { ended: ago(5) })] });
  // Newest first, still there long after a minute: no clock of the cards' own.
  for (const at of [NOW, NOW + 3_600_000]) {
    const cards = wk.workerCards(s, [], null, at);
    assert.deepEqual(cards.map((c) => [c.key, c.done]), [['main', false], ['a1', true], ['a0', true]]);
  }
  assert.equal(wk.workerCards(s, [], null, NOW + 300_000)[1].doing, 'Done 5 min ago');
  // The next prompt's state serves none, and the cards go.
  assert.equal(wk.workerCards(session({ agents_done: [] }), [], null, NOW).length, 1);
  assert.match(css, /\.wk-card\.is-done \{ opacity: 0\.55; \}/);
  assert.ok(!renderer.includes('function scheduleDoneExpiry('), 'the one-minute timer is still there');
  assert.equal(wk.workerCardsSidecarTooOld({ session: null }), true, 'a sidecar with no `now` predates the tickets');
  assert.equal(wk.workerCardsSidecarTooOld({ now: null }), false);
});

const NEXT = {
  type: 'independent-reviewer', colour: 'reviewer',
  on: { id: 'FEAT-0167', type: 'feature', title: 'Each worker has a card', rel: 'features/worker-cards/FEAT-0167.md' },
  does: 'Reviews FEAT-0167', waits_for: 'you have run TST-0103', waits_on: ['TST-0103'],
  text: 'Reviews FEAT-0167 once you have run TST-0103',
};

test('the worker that comes next has a dashed card in its colour saying what it will do and waits for', () => {
  const card = wk.nextWorkerCard(NEXT);
  assert.deepEqual(card, {
    key: 'next', name: 'independent-reviewer', colour: 'reviewer',
    text: 'Reviews FEAT-0167 once you have run TST-0103',
    title: 'independent-reviewer comes next and has not started. Reviews FEAT-0167: Each worker has a card. It waits until you have run TST-0103.',
    rel: 'features/worker-cards/FEAT-0167.md',
    note: { id: 'FEAT-0167', rel: 'features/worker-cards/FEAT-0167.md' },
  });
  assert.equal(wk.nextWorkerCard({ ...NEXT, waits_for: null, waits_on: [], text: 'Reviews FEAT-0167' }).title,
    'independent-reviewer comes next and has not started. Reviews FEAT-0167: Each worker has a card.');
  const build = fnBody('buildNextWorkerCard');
  assert.match(build, /el\.className = 'wk-card is-next';/);
  assert.match(build, /el\.dataset\.colour = card\.colour;/);
  assert.match(build, /tag\.textContent = 'next';/);
  assert.match(build, /id\.className = 'ov-typed wk-next-id';\s*id\.dataset\.type = contextTypeForId\(m\[0\]\);/, 'line 2 colours each ID by type');
  assert.match(build, /doing\.append\(card\.text\.slice\(from\)\)/, 'and keeps the words after the last one');
  assert.match(css, /\.wk-next-id \{ white-space: nowrap; \}/, 'an ID is never split');
  assert.match(css, /\.wk-card\.is-next \{ border-style: dashed; border-color: var\(--wc\);/);
  assert.match(css, /\.wk-card\.is-next \.wk-card-doing \{ white-space: normal; \}/, 'line 2 wraps, so what it waits for is not cut off');
  // After the other cards, with or without a live session.
  const draw = fnBody('drawWorkerCards');
  assert.ok(draw.indexOf('buildNextWorkerCard(next,') > draw.indexOf('buildWorkerCard(card,'), 'the dashed card is not last');
  assert.match(draw, /nextWorkerCard\(lastAgentSnap\?\.next_worker\)/);
});

test('no dashed card when the sidecar names no next worker', () => {
  assert.equal(wk.nextWorkerCard(null), null);
  assert.equal(wk.nextWorkerCard(undefined), null);
  assert.equal(wk.nextWorkerCard({ ...NEXT, text: '' }), null, 'nothing to say is no card');
  assert.match(fnBody('drawWorkerCards'), /if \(next\)\s*workerCardsList\.appendChild\(buildNextWorkerCard\(next, selectable, selectedKey === 'next'\)\)/);
});

test('the band above the terminal is gone, and the session\'s flags moved under the cards', () => {
  assert.ok(!html.includes('id="now-band"'), 'the band is still in index.html');
  assert.ok(!html.includes('now-band.js'), 'now-band.js is still loaded');
  for (const gone of ['fitNowBand', 'drawNowTrail', 'fitNowTrail', 'showAgentStrip', 'buildAgentRow', 'fillWorkerTickets']) {
    assert.ok(!renderer.includes(`function ${gone}(`), `${gone} is still in renderer.js`);
  }
  assert.ok(!/\.now-band\b|\.now-worker\b/.test(css), 'the band\'s CSS survived');
  // The cards sit in the right pane, under the context.
  const pane = html.slice(html.indexOf('<aside id="right-pane"'), html.indexOf('</aside>', html.indexOf('<aside id="right-pane"')));
  assert.ok(pane.indexOf('id="right-pane-content"') < pane.indexOf('id="worker-cards"'));
  // The queue chip, "undocumented" and the session details keep a place.
  for (const id of ['agent-strip-queue', 'agent-strip-undoc', 'agent-strip-expand']) {
    assert.ok(pane.includes(`id="${id}"`), `${id} has no place under the cards`);
  }
  // The details panel opens in the workers section, under its button (TASK-0731).
  assert.ok(pane.indexOf('id="agent-strip-detail"') > pane.indexOf('id="agent-strip-expand"'), 'the details panel does not open under the workers');
  assert.ok(!/id="agent-strip-detail"[\s\S]*id="terminal-pane"/.test(html), 'the details panel is still above the terminal');
  assert.ok(html.indexOf('<script src="./worker-cards.js">') > 0
    && html.indexOf('<script src="./worker-cards.js">') < html.indexOf('<script src="./renderer.js">'));
});

// ---- Line 3: the tasks of the worker's feature as squares (TASK-0705) ----

/** A DOM just big enough for `makePhaseSquare` and `buildWorkerSquare`. */
class FakeEl {
  constructor() {
    this.className = ''; this.title = ''; this.dataset = {}; this.style = {}; this.listeners = {};
    const el = this;
    this.classList = {
      add: (n) => { el.className = `${el.className} ${n}`.trim(); },
      contains: (n) => el.className.split(/\s+/).includes(n),
    };
  }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  click() { for (const fn of this.listeners.click ?? []) fn({ stopPropagation() {} }); }
}
function squareHarness() {
  const opened = [];
  const ctx = vm.createContext({
    document: { createElement: () => new FakeEl() },
    setNavMode: () => {}, navigateTo: (rel) => { opened.push(rel); return Promise.resolve(); },
  });
  vm.runInContext(`${fnBody('makePhaseSquare')}\n}\n${fnBody('buildWorkerSquare')}\n}\n`
    + 'globalThis.__sq = { makePhaseSquare, buildWorkerSquare };', ctx);
  return { ...ctx.__sq, opened };
}
const square = (id, extra = {}) => ({
  id, title: `${id} title`, rel: `features/f/plan/tasks/${id}.md`, status: 'backlog',
  bucket: 'backlog', state: null, type: 'task', ...extra,
});
const SQUARES = [
  square('TASK-0702', { status: 'done', bucket: 'done', state: 'delivered' }),
  square('TASK-0705', { status: 'doing', bucket: 'in_progress', state: 'doing' }),
  square('TASK-0706', { attn: true }),
];

test('line 3 carries the squares and the note each worker is on, main and agents alike', () => {
  const s = session({
    on: { id: 'TASK-0705', type: 'task' }, squares: SQUARES,
    agents: [agent('a1', 'planner', 30, { on: { id: 'TASK-0706', type: 'task' }, squares: SQUARES })],
  });
  const [main, planner] = wk.workerCards(s, [], null, NOW);
  assert.deepEqual(main.squares.map((q) => q.id), ['TASK-0702', 'TASK-0705', 'TASK-0706']);
  assert.equal(main.on, 'TASK-0705');
  assert.equal(planner.on, 'TASK-0706');
  // A worker on no note has an empty line 3, and the card hides it.
  const [bare] = wk.workerCards(session(), [], null, NOW);
  assert.deepEqual([bare.squares, bare.on], [[], '']);
  const card = fnBody('buildWorkerCard');
  assert.match(card, /for \(const item of card\.squares\)\s*todo\.appendChild\(buildWorkerSquare\(item, card\)\)/);
  assert.match(card, /todo\.hidden = card\.squares\.length === 0;/);
  assert.match(css, /\.wk-card-todo\[hidden\] \{ display: none; \}/);
});

test('a square on a card is the overview\'s square for the same note', () => {
  const { makePhaseSquare, buildWorkerSquare } = squareHarness();
  const card = { main: true, name: 'main', on: '' };
  for (const item of SQUARES) {
    const overview = makePhaseSquare(item, false);
    const mine = buildWorkerSquare(item, card);
    assert.equal(mine.className, overview.className);
    assert.deepEqual(mine.dataset, overview.dataset);
    assert.equal(mine.title, overview.title);
  }
  // A feature is the 12 px square, as on the overview.
  assert.match(buildWorkerSquare(square('FEAT-0167', { type: 'feature' }), card).className, /\bis-feature\b/);
  // No second colour code: line 3 adds no fill or colour rule of its own.
  const rules = css.match(/\.wk-card-todo[^{]*\{[^}]*\}/g) ?? [];
  assert.ok(rules.length >= 2);
  for (const rule of rules) assert.doesNotMatch(rule, /background|(^|[^-])color:/, rule);
});

test('the ring is on the worker\'s own note and nowhere else, and hover says whose', () => {
  const { buildWorkerSquare } = squareHarness();
  const card = { main: false, name: 'planner', on: 'TASK-0705' };
  const drawn = SQUARES.map((item) => buildWorkerSquare(item, card));
  assert.deepEqual(drawn.map((sq) => sq.classList.contains('wk-own')), [false, true, false]);
  assert.match(drawn[1].title, /^TASK-0705 TASK-0705 title \(doing\) — in progress\nplanner is on this note$/);
  assert.doesNotMatch(drawn[0].title, /is on this note/);
  // The ring is the worker's colour, round, and set off further than the
  // square outline that marks doing under reduced motion.
  const ring = css.match(/\.wk-card-todo \.ov-phase-sq\.wk-own::before(?:,\n[^{]*)? \{[^}]*\}/)?.[0] ?? '';
  assert.match(ring, /border: 1\.5px solid var\(--wc\)/);
  assert.match(ring, /border-radius: 50%/);
  assert.match(ring, /inset: -4px/);
  assert.match(css, /\[data-state="doing"\] \{\s*animation: none;\s*outline: 1\.5px solid currentColor;\s*outline-offset: 1\.5px;/);
});

test('a square follows its note: a changed note re-reads the state and redraws the cards', () => {
  const start = renderer.indexOf("es.addEventListener('file-changed'");
  assert.ok(start >= 0);
  const listener = renderer.slice(start, renderer.indexOf('});', start));
  assert.match(listener, /scheduleAgentSnapshotRefresh\(\)/);
  assert.match(fnBody('refreshAgentSnapshot'), /showWorkerCards\(/);
});

test('a click on a square opens its note and does not select the card', () => {
  const { buildWorkerSquare, opened } = squareHarness();
  buildWorkerSquare(SQUARES[1], { main: true, name: 'main', on: 'TASK-0705' }).click();
  assert.deepEqual(opened, ['features/f/plan/tasks/TASK-0705.md']);
  assert.match(fnBody('buildWorkerCard'), /todo\.addEventListener\('click', \(e\) => e\.stopPropagation\(\)\)/);
});

test('a held card can be selected, and shows it is (TASK-0723)', () => {
  const build = fnBody('buildWorkerCard');
  // Selectable depends on the route alone, never on a held prompt.
  assert.match(build, /\n\s*if \(selectable\) \{\s*el\.classList\.add\('is-selectable'\)/);
  assert.match(build, /classList\.toggle\('is-selected', selectable && selected\)/);
  const rule = css.match(/\.wk-card\.is-held\.is-selected \{[^}]*\}/);
  assert.ok(rule, 'no rule for a held, selected card: the held outline hides the selection');
  assert.match(rule[0], /box-shadow: 0 0 0 1px var\(--severity-critical\), 0 0 0 3px var\(--wc\)/);
});

// ---- The dashed card selects like the others (TASK-0734) ----------------

function nextHarness() {
  const picked = []; const opened = [];
  const doc = { createElement: () => Object.assign(new FakeEl(), {
    append() {}, setAttribute() {}, matchAll: undefined,
  }) };
  const ctx = vm.createContext({
    document: doc, contextTypeForId: () => 'feature',
    selectWorkerCard: (card) => picked.push(card.key),
    navigateTo: (rel) => { opened.push(rel); return Promise.resolve(); },
  });
  vm.runInContext(`${fnBody('buildNextWorkerCard')}\n}\nglobalThis.__b = buildNextWorkerCard;`, ctx);
  return { build: ctx.__b, picked, opened };
}

test('a click on the dashed card selects it and leaves the page where it is', () => {
  const h = nextHarness();
  const card = wk.nextWorkerCard(NEXT);
  const el = h.build(card, true, false);
  assert.ok(el.classList.contains('is-selectable'));
  assert.ok(!el.classList.contains('is-selected'));
  el.click();
  assert.deepEqual([h.picked, h.opened], [['next'], []], 'the click opened the note as the page');
  assert.ok(h.build(card, true, true).classList.contains('is-selected'), 'no ring when selected');
  // Where a note is open as the page, it is not selectable, like the others.
  const off = h.build(card, false, true);
  assert.ok(!off.classList.contains('is-selectable') && !off.classList.contains('is-selected'));
  off.click();
  assert.deepEqual(h.picked, ['next']);
  // A next worker with no note says what it will do and selects nothing.
  assert.equal(wk.nextWorkerCard({ ...NEXT, on: { id: '', type: '', title: '', rel: null } }).note, null);
  assert.ok(!h.build({ ...card, note: null }, true, false).classList.contains('is-selectable'));
});

test('the selection follows the dashed card, and main can be selected after it', () => {
  const draw = fnBody('drawWorkerCards');
  assert.match(draw, /const still = sel\.key === 'next' \? next : cards\.find\(\(c\) => c\.key === sel\.key\);/);
  assert.ok(draw.indexOf('const next = ') < draw.indexOf('const still = '), 'the dashed card is read after the selection');
  const sel = fnBody('selectWorkerCard');
  // main after the dashed card: main is selected again.
  const main = wk.workerCards(session(), [], null, NOW)[0];
  const box = vm.createContext({ drawWorkerCards() {}, loadContextPane: async () => {}, contextRoute: '', currentRel: '' });
  vm.runInContext(`var contextSelection = null;\n${sel}\n}\nglobalThis.__s = selectWorkerCard; globalThis.__get = () => JSON.stringify(contextSelection);`, box);
  box.__s(wk.nextWorkerCard(NEXT));
  assert.deepEqual(JSON.parse(box.__get()), { worker: 'independent-reviewer', note: { id: 'FEAT-0167', rel: 'features/worker-cards/FEAT-0167.md' }, key: 'next' });
  box.__s(main);
  assert.deepEqual(JSON.parse(box.__get()), { worker: 'main', note: null });
});

test('a worker picked on a project card is selected when its project\'s cards arrive (TASK-0737)', () => {
  assert.match(fnBody('drawWorkerCards'), /applyWorkerPick\(cards\);\s*const sel = contextSelection;/);
  const box = vm.createContext({ loaded: 0, contextRoute: '', currentRel: '~overview' });
  box.loadContextPane = async () => { box.loaded += 1; };
  vm.runInContext(`var contextSelection = { worker: 'main', note: null }; var workerPick = null; var activeId = 'ws2';\n${fnBody('applyWorkerPick')}\n}\n`
    + 'globalThis.__pick = (p) => { workerPick = p; }; globalThis.__apply = applyWorkerPick;'
    + 'globalThis.__get = () => JSON.stringify({ sel: contextSelection, pick: workerPick });', box);
  const planner = agent('a1', 'planner', 60, { tickets: [ticket('TASK-0737', 'read', 5)] });
  const cards = JSON.parse(JSON.stringify(wk.workerCards(session({ agents: [planner] }), [], null, NOW)));
  const state = () => JSON.parse(box.__get());

  // The project's cards have not arrived: the pick waits.
  box.__pick({ wsId: 'ws2', key: 'a1' });
  box.__apply([]);
  assert.deepEqual(state().pick, { wsId: 'ws2', key: 'a1' });
  assert.equal(state().sel.worker, 'main');
  // Another project's cards do not take it.
  vm.runInContext("activeId = 'ws1'", box);
  box.__apply(cards);
  assert.deepEqual(state().pick, { wsId: 'ws2', key: 'a1' });
  // They arrive: the agent is selected, and the context shows its note.
  vm.runInContext("activeId = 'ws2'", box);
  box.__apply(cards);
  assert.deepEqual(state(), { sel: { worker: 'planner', note: { id: 'TASK-0737', rel: 'x/TASK-0737.md' }, key: 'a1' }, pick: null });
  assert.equal(box.loaded, 1);
  // A worker gone by then leaves the selection alone, and the pick is spent.
  vm.runInContext("contextSelection = { worker: 'main', note: null }", box);
  box.__pick({ wsId: 'ws2', key: 'gone' });
  box.__apply(cards);
  assert.deepEqual(state(), { sel: { worker: 'main', note: null }, pick: null });
  assert.equal(box.loaded, 1);
});


test('a worker on an issue that waits on your check says so under line 2 (TASK-0809)', () => {
  const CHECK = 'On an iPad, relaunch: the trainer is still set up.';
  const s = session({
    on: { id: 'ISS-0364', type: 'issue', check: CHECK },
    agents: [
      agent('a1', 'planner', 30, { on: { id: 'ISS-0364', type: 'issue', check: CHECK } }),
      agent('a2', 'Explore', 20, { on: { id: 'TASK-0706', type: 'task' } }),
    ],
  });
  const [main, planner, explore] = wk.workerCards(s, [], null, NOW);
  assert.deepEqual([main.check, planner.check, explore.check], [CHECK, CHECK, '']);
  assert.equal(wk.workerCheckLine(main), 'ISS-0364 waits on your check');
  assert.equal(wk.workerCheckLine(explore), '', 'a note that waits on nothing draws no line');
  assert.equal(wk.workerCheckLine({ on: '', check: CHECK }), '', 'a worker on no note draws no line');
  // The card draws the line under line 2, with the check on hover, and hides it otherwise.
  const card = fnBody('buildWorkerCard');
  assert.match(card, /const checkText = workerCheckLine\(card\);/);
  assert.match(card, /check\.className = 'wk-card-check';\s*check\.textContent = checkText;/);
  assert.match(card, /check\.title = card\.check \? `The check: \$\{card\.check\}` : '';/);
  assert.match(card, /check\.hidden = !checkText;/);
  assert.match(css, /\.wk-card-check\[hidden\] \{ display: none; \}/);
});

test('the dashed card for closing an issue gives the check on hover (TASK-0809)', () => {
  const next = {
    type: 'main', colour: 'main',
    on: { id: 'ISS-0364', type: 'issue', title: 'Forgotten trainer', rel: 'issues/ISS-0364.md' },
    does: 'Closes ISS-0364', waits_for: 'you have done its check', waits_on: [],
    check: 'Relaunch: the trainer is still set up.',
    text: 'Closes ISS-0364 once you have done its check',
  };
  const card = wk.nextWorkerCard(next);
  assert.equal(card.name, 'main');
  assert.equal(card.colour, 'main');
  assert.equal(card.text, 'Closes ISS-0364 once you have done its check');
  assert.equal(card.title, 'main comes next and has not started. Closes ISS-0364: Forgotten trainer. It waits until you have done its check.\nThe check: Relaunch: the trainer is still set up.');
  assert.deepEqual(card.note, { id: 'ISS-0364', rel: 'issues/ISS-0364.md' });
});

test('the cache word is re-aged to now before it is drawn (TASK-0813)', () => {
  // The reading is worded when it is fetched, and an idle session fetches
  // nothing new: drawn as read, a card said warm for hours.
  assert.match(fnBody('buildWorkerCard'), /cacheBadge\(cacheAt\(card\.cache, Date\.now\(\)\)\)/);
});

// Main's card says how the session's cost splits between main and its
// sub-agents, so a Fable session doing everything itself shows (setup C).
const SPLIT = {
  main: { cost_usd: 5.21, by_model: [{ model: 'claude-fable-5-2', cost_usd: 5.21 }] },
  agents: { count: 3, cost_usd: 1.98, by_model: [
    { model: 'claude-opus-5-5', cost_usd: 1.6, agents: 1 },
    { model: 'claude-sonnet-5-5', cost_usd: 0.38, agents: 2 },
  ] },
};

test("main's card splits the session's cost between main and its sub-agents", () => {
  const [main, planner] = wk.workerCards(session({ share: SPLIT, agents: [agent('a1', 'planner', 30)] }), [], null, NOW);
  // 5.21 / 7.19 is 72.5%, 1.60 is 22.3%, 0.38 is 5.3%: the spare point goes to the largest remainder.
  assert.equal(main.share, 'main 73% · sub-agents 27% (Opus 22%, Sonnet 5%)');
  assert.equal(main.shareTitle, "The cockpit's estimate at list prices from the transcripts. The cost on this card is Claude Code's own figure and can differ. Main session: ~$5.21 (Fable 5.2). 3 sub-agents: ~$1.98 (Opus 5.5 ~$1.60 in 1, Sonnet 5.5 ~$0.38 in 2).");
  assert.equal(planner.share, '', "an agent's card has no split");
  // The card draws it under line 2, the amounts on hover, hidden when empty.
  const card = fnBody('buildWorkerCard');
  assert.match(card, /share\.className = 'wk-card-share';\s*share\.textContent = card\.share;\s*share\.title = card\.shareTitle;\s*share\.hidden = !card\.share;/);
  assert.match(card, /el\.append\(head, doing, back, check, share, todo, notes\);/);
  assert.match(css, /\.wk-card-share\[hidden\] \{ display: none; \}/);
});

test('a session with no sub-agents is all main, and one with no split says nothing', () => {
  const alone = { main: { cost_usd: 2.5, by_model: [{ model: 'claude-fable-5-2', cost_usd: 2.0 }, { model: 'claude-opus-5-5', cost_usd: 0.5 }] },
    agents: { count: 0, cost_usd: 0, by_model: [] } };
  assert.deepEqual(wk.workerShareLine(alone), {
    text: 'main 100% · no sub-agents',
    title: "The cockpit's estimate at list prices from the transcripts. The cost on this card is Claude Code's own figure and can differ. Main session: ~$2.50 (Fable 5.2 ~$2.00, Opus 5.5 ~$0.50). No sub-agents so far.",
  });
  const [main] = wk.workerCards(session(), [], null, NOW);
  assert.deepEqual([main.share, main.shareTitle], ['', ''], 'an older sidecar, or no transcript yet: no line');
  assert.equal(wk.workerShareLine(null), null);
  assert.equal(wk.workerShareLine({ main: { cost_usd: 0, by_model: [] }, agents: { count: 1, cost_usd: 0, by_model: [] } }), null, 'nothing spent, nothing to split');
});

test('a model whose share rounds to 0% leaves the line but stays in the tooltip', () => {
  const split = { main: { cost_usd: 6, by_model: [{ model: 'claude-fable-5-2', cost_usd: 6 }] },
    agents: { count: 2, cost_usd: 4, by_model: [
      { model: 'claude-opus-5-5', cost_usd: 3.98, agents: 1 },
      { model: 'claude-haiku-5-5', cost_usd: 0.02, agents: 1 },
    ] } };
  const got = wk.workerShareLine(split);
  assert.equal(got.text, 'main 60% · sub-agents 40% (Opus 40%)');
  assert.match(got.title, /2 sub-agents: ~\$4\.00 \(Opus 5\.5 ~\$3\.98 in 1, Haiku 5\.5 ~\$0\.02 in 1\)\.$/);
  // The percentages always sum to 100.
  const thirds = wk.workerShareLine({ main: { cost_usd: 1, by_model: [] }, agents: { count: 2, cost_usd: 2, by_model: [
    { model: 'claude-opus-5-5', cost_usd: 1, agents: 1 }, { model: 'claude-sonnet-5-5', cost_usd: 1, agents: 1 }] } });
  assert.equal(thirds.text, 'main 34% · sub-agents 66% (Opus 33%, Sonnet 33%)');
});

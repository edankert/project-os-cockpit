// The bar's wiring in renderer.js (FEAT-0172, TASK-0759): what the pure
// functions in answer-bar.js cannot show.
//
// Runs the bar block of the built renderer.js against a fake bar element and
// a fake document. Each test fails when one promise breaks:
//
// - the bar's keys act only while the bar has focus: a letter typed anywhere
//   else answers nothing, and ⌘J moves the focus into the bar, also when
//   the key was typed inside a framed page (the app menu's ⌘J, TASK-0803);
// - a held permission prompt in the open project is shown before any card,
//   and while it is shown `a` approves it rather than accepting the card;
// - with no prompt, `a` accepts the card on screen and a digit picks its
//   option.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cut } from './queue-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let barSrc;
let queueSrc;
let block;
before(async () => {
  barSrc = await fs.readFile(path.join(dist, 'answer-bar.js'), 'utf-8');   // fail loudly rather than skip
  // The bar's block calls the overview queue's functions (FEAT-0177).
  queueSrc = await fs.readFile(path.join(dist, 'overview-queue.js'), 'utf-8');
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('const barState = {');
  const jKey = renderer.indexOf("e.key === 'j'", start);
  assert.ok(start >= 0 && jKey > start, 'the bar block is not in renderer.js');
  const end = renderer.indexOf('\n});\n', jKey) + '\n});\n'.length;
  block = renderer.slice(start, end);
});

class FakeEl {
  constructor() { this.listeners = {}; this.hidden = false; this.innerHTML = ''; this.className = ''; this.focused = false; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  contains() { return this.focused; }
  focus() { this.focused = true; }
  querySelector() { return null; }
}

/** The bar block, run with a card and optionally a held prompt. */
function load({ prompt = false, docView = null, cards = null, card: shown = null, nextDue = null, lapsed = [] } = {}) {
  // What the sidecar answers; a test changes it between refreshes.
  const feed = { cards: cards ?? [], lapsed };
  const bar = new FakeEl();
  // Just enough of a document for `barMarkQuote`: a tree walker over a fake
  // root's text nodes, and a range that records what it would wrap.
  const marked = [];
  const doc = { listeners: {}, activeElement: null, addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); },
    getElementById: (id) => (id === 'answer-bar' ? bar : null),
    createTreeWalker: (root) => { let k = -1; return { nextNode: () => root.texts[++k] ?? null }; },
    createRange: () => {
      const r = {};
      return { setStart(t, i) { r.t = t; r.from = i; }, setEnd(_t, i) { r.to = i; },
        surroundContents(mark) { marked.push(r.t.data.slice(r.from, r.to)); mark.wrapped = true; } };
    },
    createElement: () => ({}) };
  // The open "What the agent receives" box, which the preview fills in place.
  const receiveEl = { textContent: '' };
  doc.getElementById = (id) => (id === 'answer-bar' ? bar : id === 'bar-receive-text' ? receiveEl : null);
  const timers = [];
  let fetches = 0;
  const calls = [];
  const saids = [];
  const env = {
    document: doc,
    activeId: 'ws1',
    sidecarBaseUrl: 'http://127.0.0.1:1',
    workspaces: [{ id: 'ws1', name: 'your-puzzle' }],
    phaseListItems: [],
    phaseSitCount: () => 0,
    phaseListVisible: (items) => items ?? [],
    // The overview queue's hooks live outside the bar's block (FEAT-0177).
    queueAnswered: (_c, _v, said) => { saids.push(said); }, queueDispatch: () => {}, queueFollowWorkspace: () => {}, queuePlaceBar: () => {},
    queueHoldsPage: () => false, queueFocusSelected: () => {}, queueCurrentRows: () => [],
    queueFetchRowCard: async () => null, queueOpenItem: async () => {}, queueOpenRow: () => {}, queueStartPass: async () => {},
    // The counts are fetched again after an answer (TASK-0805); outside the bar's block.
    refreshObligationBadges: async () => {},
    approvalsByWs: new Map(prompt ? [['ws1', [{ approval_id: 'ap1', tool: 'Bash', prompt: 'ls', status: 'open' }]]] : []),
    cockpitApi: { approvals: { answer: async (ws, id, decision) => { calls.push(['prompt', id, decision]); return { ok: true }; } } },
    sidecarPost: async (p, body) => {
      if (p === '/api/cockpit/cards/preview') {
        calls.push(['preview', body]);
        return { ok: true, status: 200, json: async () => ({ ok: true, text: `Edwin answered your card: ${JSON.stringify(body.parts ?? body.option ?? null)}` }) };
      }
      calls.push(['answer', body]); return { ok: true, json: async () => ({ ok: true }) };
    },
    showStatus: () => {}, scheduleHide: () => {}, navigateTo: async () => {}, stripFragment: (s) => s,
    currentRel: 'requirements/REQ-0109.md', docView: docView ?? { querySelectorAll: () => [], prepend() {} }, terminalPane: { hidden: true }, term: null,
    NodeFilter: { SHOW_TEXT: 4 },
    fetch: async () => { fetches += 1; return { ok: true, json: async () => ({ cards: feed.cards, answers: [], lapsed: feed.lapsed, next_due: nextDue }) }; },
    // The Now trail the strip reads (FEAT-0163); none in these tests.
    lastAgentSnap: null,
    setTimeout: (fn, ms) => { timers.push({ fn, ms, cleared: false }); return timers.length; },
    clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].cleared = true; },
  };
  const names = Object.keys(env);
  const run = new Function(...names, `${barSrc}\n${queueSrc}\n${block}\nreturn { barState, paintBar, refreshBarCards, barMarkPassage, barMarkQuote, barTakeFocus, setActive: (v) => { activeId = v; } };`);
  const api = run(...names.map((n) => env[n]));
  const card = shown ?? { card_id: 'c1', kind: 'question', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
    title: 'Unlimited puzzles?', options: ['Yes', 'No'], asked_by: 'agent' };
  api.barState.cards = [card];
  api.barState.draftFor = card.card_id;
  api.barState.draft = { ...api.barState.draft, parts: (card.parts ?? []).map(() => null) };
  api.paintBar();
  const key = (target, k, mods = {}) => {
    const e = { key: k, target: { matches: () => false }, preventDefault() {}, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...mods };
    for (const fn of target.listeners.keydown ?? []) fn(e);
  };
  const click = (act) => {
    const e = { target: { closest: (sel) => (sel === '[data-bar-act]' ? { dataset: { barAct: act } } : null) },
      preventDefault() {} };
    for (const fn of bar.listeners.click ?? []) fn(e);
  };
  const pick = (n) => {
    const e = { target: { closest: (sel) => (sel === '[data-bar-option]' ? { dataset: { barOption: String(n) } } : null) },
      preventDefault() {} };
    for (const fn of bar.listeners.click ?? []) fn(e);
  };
  return { pick, saids, bar, doc, calls, api, key, click, feed, timers, marked, receiveEl, fetches: () => fetches };
}

const settle = () => new Promise((r) => setTimeout(r, 0));

test("a letter typed outside the bar answers nothing, and ⌘J puts the keyboard in the bar", async () => {
  const { bar, doc, calls, key } = load();
  key(doc, 'a');
  key(doc, '1');
  await settle();
  assert.deepEqual(calls, [], 'a key on the page reached the card');
  assert.equal(bar.focused, false);
  key(doc, 'j', { metaKey: true });
  assert.equal(bar.focused, true, '⌘J does not focus the bar');
});

// A key typed inside a widget or any framed page goes to the frame's own
// document, so the listener above never sees it. The app menu's ⌘J fires
// before any page does and sends `menu:focus-bar`; the renderer answers it
// with the same function (TASK-0803, found by TST-0111's agent pre-walk).
test("⌘J typed inside a framed page reaches the bar through the app menu", async () => {
  const main = await fs.readFile(path.join(dist, '..', 'main.js'), 'utf-8');
  const item = main.slice(main.indexOf("label: 'Answer bar'"), main.indexOf("label: 'Answer bar'") + 300);
  assert.ok(main.includes("label: 'Answer bar'"), 'the app menu has no Answer bar item');
  assert.match(item, /accelerator: isMac \? 'Cmd\+J'/, 'the Answer bar item has no ⌘J');
  assert.match(item, /send\('menu:focus-bar'\)/, 'the Answer bar item does not tell the window');
  const preload = await fs.readFile(path.join(dist, '..', 'preload.js'), 'utf-8');
  assert.match(preload, /onFocusBar:[\s\S]{0,200}ipcRenderer\.on\('menu:focus-bar'/, 'the preload does not pass menu:focus-bar on');
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  assert.match(renderer, /cockpitApi\.menu\.onFocusBar\(\(\) => \{ barTakeFocus\(\); \}\)/, 'the renderer does not answer menu:focus-bar');

  const { bar, api } = load();
  assert.equal(api.barTakeFocus(), true);
  assert.equal(bar.focused, true, 'the menu route does not focus the bar');
  const hidden = load();
  hidden.bar.hidden = true;
  assert.equal(hidden.api.barTakeFocus(), false, 'a hidden bar took the keyboard');
  assert.equal(hidden.bar.focused, false);
});

test('with no prompt, a digit picks an option and `a` accepts the card on screen', async () => {
  const { bar, calls, api, key } = load();
  assert.match(bar.className, /bar-card/);
  key(bar, '2');
  assert.equal(api.barState.draft.option, 2);
  key(bar, 'a');
  await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['answer', { card_id: 'c1', verb: 'accept', option: 2 }]);
});

test('on a question card a pick stays on its question, the note box takes words, arrows move, and ⌘⏎ in the note accepts', async () => {
  const card = { card_id: 'c2', kind: 'question', note_id: 'TASK-0037', note_rel: 'tasks/TASK-0037.md', title: '2 questions', options: [],
    parts: [{ title: 'Horns?', options: ['Yes', 'Not yet: say in the note field what you see'] }, { title: 'Commit?', options: ['Commit', 'Wait'] }],
    asked_by: 'agent:claude' };
  const { bar, calls, api, key } = load({ card });
  key(bar, '2');
  assert.equal(api.barState.draft.part, 0, 'the pick moved off its question');
  assert.equal(api.barState.noteFocus, true, 'an option that asks for a note does not send the keyboard to the note box');
  assert.match(bar.innerHTML, /bar-notebox owes/);
  const note = { matches: (sel) => sel.includes('data-bar-note'), value: 'the right horn comes out at the forearm' };
  for (const fn of bar.listeners.input ?? []) fn({ target: note, isComposing: false });
  assert.deepEqual(JSON.parse(JSON.stringify(api.barState.draft.parts[0])), { option: 2, text: 'the right horn comes out at the forearm' });
  assert.doesNotMatch(bar.innerHTML, /bar-notebox owes/, 'the box stays amber after the note is written');
  key(bar, 'ArrowDown');
  assert.equal(api.barState.draft.part, 1);
  key(bar, '1');
  key(bar, 'ArrowUp');
  assert.equal(api.barState.draft.part, 0);
  key(bar, 'Enter', { target: note, metaKey: true });
  await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['answer', { card_id: 'c2', verb: 'accept',
    parts: [{ option: 2, text: 'the right horn comes out at the forearm' }, { option: 1, text: '' }] }]);
});

test('"What the agent receives" opens with w, asks the sidecar once the draft is still, and fills in place', async () => {
  const card = { card_id: 'c3', kind: 'question', note_id: 'TASK-0037', note_rel: 'tasks/TASK-0037.md', title: '2 questions', options: [],
    parts: [{ title: 'Horns?', options: ['Yes', 'No'] }, { title: 'Commit?', options: ['Commit', 'Wait'] }], asked_by: 'agent:claude' };
  const { bar, calls, api, key, timers, receiveEl } = load({ card });
  assert.match(bar.innerHTML, /data-bar-act="receive" aria-expanded="false"/);
  assert.doesNotMatch(bar.innerHTML, /bar-receive-text/, 'the box is open before it is asked for');
  key(bar, 'w');
  assert.match(bar.innerHTML, /aria-expanded="true"/);
  assert.match(bar.innerHTML, /<pre id="bar-receive-text" class="bar-receive-text">…<\/pre>/);
  key(bar, '1');
  // Only the last timer is live: a pick inside the wait asks once.
  const live = timers.filter((t) => !t.cleared && t.ms === 250);
  assert.equal(live.length, 1);
  await live[0].fn();
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['preview', { card_id: 'c3', verb: 'accept', parts: [{ option: 1, text: '' }, { option: null, text: '' }] }]]);
  assert.equal(receiveEl.textContent, 'Edwin answered your card: [{"option":1,"text":""},{"option":null,"text":""}]');
  assert.equal(api.barState.receiveText, receiveEl.textContent, 'a repaint would lose the text');
  // The next card never shows this card's message, even for a moment.
  const next = { ...card, card_id: 'c4' };
  api.barState.cards = [next];
  api.barState.draftFor = 'c4';
  api.paintBar();
  assert.match(bar.innerHTML, /<pre id="bar-receive-text" class="bar-receive-text">…<\/pre>/, 'the last card\'s message showed on the next card');
  key(bar, 'w');
  assert.doesNotMatch(bar.innerHTML, /bar-receive-text/);
});

test('a held prompt is shown before any card, and `a` approves it rather than accepting the card', async () => {
  const { bar, calls, key } = load({ prompt: true });
  assert.match(bar.className, /bar-prompt/);
  assert.match(bar.innerHTML, /wants to run/);
  assert.doesNotMatch(bar.innerHTML, /Unlimited puzzles/);
  key(bar, 'a');
  await settle();
  assert.deepEqual(calls, [['prompt', 'ap1', 'granted']]);
});

test('once the last card is answered, its highlight leaves the note', async () => {
  const unwrapped = [];
  const mark = { childNodes: [], replaceWith() { unwrapped.push('mark'); } };
  const heading = { classList: { remove: (c) => unwrapped.push(c) } };
  const docView = {
    querySelectorAll: (sel) => (sel === 'mark.bar-passage' ? [mark] : sel === '.bar-passage-heading' ? [heading] : []),
    prepend() {},
  };
  // The card on screen was answered; the sidecar now lists none.
  const { api } = load({ docView, cards: [] });
  await api.refreshBarCards();
  assert.deepEqual(unwrapped, ['mark', 'bar-passage-heading'], 'the marks stay when no card follows');
});

// ---- the review's findings, round 1 (TASK-0787) ----

test('a key does nothing for an answer the bar draws disabled; Later still goes', async () => {
  const card = { card_id: 'c2', kind: 'question', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
    title: '2 questions', options: [], asked_by: 'agent',
    parts: [{ title: 'One?', options: ['Y', 'N'] }, { title: 'Two?', options: ['A', 'B'] }] };
  const { bar, calls, api, key } = load({ card });
  assert.match(bar.innerHTML, /data-bar-answer="accept" disabled/);
  key(bar, 'a');
  key(bar, 'r');
  key(bar, 'c');
  await settle();
  assert.deepEqual(calls, [], 'a key sent an answer the bar draws disabled');
  assert.equal(api.barState.draft.mode, '', 'a disabled Reply opened its text box');
  key(bar, 'l');
  await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['answer', { card_id: 'c2', verb: 'later' }]]);
});

test('the bar looks again when the next card put away with Later is due, with one timer', async () => {
  const due = new Date(Date.now() + 60_000).toISOString();
  const { api, timers, fetches } = load({ nextDue: due });
  await api.refreshBarCards();
  const live = timers.filter((t) => !t.cleared);
  assert.equal(live.length, 1, 'no timer to the next Later card');
  assert.ok(live[0].ms > 59_000 && live[0].ms <= 61_500, `the timer is set to ${live[0].ms} ms`);
  await api.refreshBarCards();
  assert.equal(timers.filter((t) => !t.cleared).length, 1, 'a second refresh left two timers');
  const before = fetches();
  timers.filter((t) => !t.cleared)[0].fn();
  await settle();
  assert.equal(fetches(), before + 1, 'the timer did not fetch the cards again');
});

test('the real barMarkQuote marks the quoted characters in nodes with runs of spaces and newlines', () => {
  const { api, marked } = load();
  const root = { texts: [
    { data: 'Intro.   \n\n  The   description\n mentions ' },
    { data: 'neither ads' },
    { data: '  nor\n  unlimited puzzles.  End' },
  ] };
  const first = api.barMarkQuote(root, 'description mentions neither ads nor unlimited puzzles');
  assert.ok(first && first.wrapped, 'no mark was returned');
  assert.equal(first.className, 'bar-passage');
  assert.deepEqual(marked, ['description\n mentions ', 'neither ads', '  nor\n  unlimited puzzles']);
});

// ---- the lapsed view has a way out (FEAT-0178, TASK-0788) ----

const lapsedCard = { card_id: 'l1', kind: 'question', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
  title: 'Old question?', options: ['Yes', 'No'], asked_by: 'agent', assumption: 'keep it',
  lapse: { assumption: 'keep it', hours: 24 }, status: 'lapsed' };

async function intoLapsed(extra = {}) {
  const t = load({ cards: [], lapsed: [lapsedCard], ...extra });
  await t.api.refreshBarCards();
  assert.match(t.bar.innerHTML, /<b>1<\/b> lapsed<\/button>/);
  t.click('show-lapsed');
  await settle();
  assert.match(t.bar.innerHTML, /Old question\?/, 'the lapsed card is not shown');
  return t;
}

test('Esc leaves the lapsed cards and the quiet bar is back', async () => {
  const t = await intoLapsed();
  t.key(t.bar, 'Escape');
  await settle();
  assert.equal(t.api.barState.showLapsed, false);
  assert.match(t.bar.innerHTML, /Nothing waits on you/);
});

test('the Back button on a lapsed card leaves the lapsed cards', async () => {
  const t = await intoLapsed();
  assert.match(t.bar.innerHTML, /data-bar-act="leave-lapsed"/);
  t.click('leave-lapsed');
  await settle();
  assert.equal(t.api.barState.showLapsed, false);
  assert.match(t.bar.innerHTML, /Nothing waits on you/);
});

test('a question asked while Edwin reads the lapsed cards is shown, not hidden behind them', async () => {
  const t = await intoLapsed();
  t.feed.cards = [{ card_id: 'o1', kind: 'question', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
    title: 'A fresh question?', options: ['Yes', 'No'], asked_by: 'agent' }];
  await t.api.refreshBarCards();
  assert.match(t.bar.innerHTML, /A fresh question\?/);
  assert.equal(t.api.barState.showLapsed, false);
  assert.match(t.bar.innerHTML, /1 more lapsed into the agent's assumption/, 'the lapsed card is still counted');
});

test('a note opened for a card is scrolled to its passage, not to the top', async () => {
  // TASK-0799, found walking TST-0114 step 2 in the harness: the quote was
  // marked, then the next frame of `applyScrollTarget` set the top again.
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const fn = cut(renderer, 'applyScrollTarget');
  const scrolled = [];
  const passage = { scrollIntoView: (o) => scrolled.push(o) };
  const view = (marked) => ({ scrollTop: 500, querySelector: (sel) => (marked && sel.includes('mark.bar-passage') ? passage : null) });
  const run = (docView, fromHistory, keepScroll) => {
    const frames = [];
    const apply = new Function('docView', 'requestAnimationFrame', 'scrollPositions', 'CSS', `${fn}\nreturn applyScrollTarget;`)(
      docView, (cb) => frames.push(cb), new Map([['a.md', 120]]), { escape: (s) => s });
    apply('a.md', null, fromHistory, keepScroll);
    frames.forEach((cb) => cb());
    return docView;
  };
  assert.equal(run(view(true), false).scrollTop, 500, 'the top was set over the passage');
  assert.deepEqual(scrolled, [{ block: 'center' }], 'the passage was not scrolled into view');
  // Without a passage, a new note opens at the top; history and a held
  // position still win over the passage.
  assert.equal(run(view(false), false).scrollTop, 0);
  scrolled.length = 0;
  assert.equal(run(view(true), true).scrollTop, 120);
  assert.equal(run(view(true), false, 42).scrollTop, 42);
  assert.deepEqual(scrolled, []);
});

test('switching project leaves the lapsed view', async () => {
  const t = await intoLapsed();
  t.api.setActive('ws2');
  await t.api.refreshBarCards();
  assert.equal(t.api.barState.showLapsed, false);
  assert.match(t.bar.innerHTML, /Nothing waits on you/);
});

// ---- a question that takes several options (FEAT-0190, TASK-0857) ----------

const SEVERAL = { card_id: 'm1', kind: 'question', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
  title: 'Which formats?', options: ['CSV: comma separated', 'JSON'], several: true, asked_by: 'agent' };
const ticks = (api) => JSON.parse(JSON.stringify(api.barState.draft.options ?? []));
const inNote = { matches: (sel) => sel === 'textarea[data-bar-note]' };

test('digits and clicks tick and untick; keys typed in the note box do neither', async () => {
  const { bar, calls, api, key, pick } = load({ card: SEVERAL });
  bar.focused = true;
  key(bar, '2');
  pick(1);
  assert.deepEqual(ticks(api), [1, 2]);
  key(bar, '2');
  key(bar, '9');
  assert.deepEqual(ticks(api), [1]);
  pick(1);
  assert.deepEqual(ticks(api), []);
  let stopped = false;
  for (const k of ['1', 'a', ' ', 'Enter']) {
    for (const fn of bar.listeners.keydown) {
      fn({ key: k, target: inNote, preventDefault() { stopped = true; }, metaKey: false, ctrlKey: false, altKey: false });
    }
  }
  await settle();
  assert.deepEqual(ticks(api), []);
  assert.deepEqual(calls, []);
  assert.equal(stopped, false, 'a key typed in the note box was taken from it');
});

test('Space and Enter on a focused option are left to the button, which ticks it', async () => {
  const { bar, api, calls } = load({ card: SEVERAL });
  let stopped = false;
  for (const k of [' ', 'Enter']) {
    for (const fn of bar.listeners.keydown) {
      fn({ key: k, target: { matches: () => false }, preventDefault() { stopped = true; }, metaKey: false, ctrlKey: false, altKey: false });
    }
  }
  await settle();
  assert.equal(stopped, false, 'the bar acted on the key before the button could');
  assert.deepEqual(calls, []);
  assert.match(bar.innerHTML, /<button type="button" class="bar-qopt several"/);
});

test('a key accepts only once something is ticked, and sends every tick', async () => {
  const { bar, calls, key, saids } = load({ card: SEVERAL });
  key(bar, 'a');
  await settle();
  assert.deepEqual(calls, []);
  key(bar, '2');
  key(bar, '1');
  key(bar, 'a');
  await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['answer', { card_id: 'm1', verb: 'accept', options: [1, 2] }]]);
  assert.deepEqual(saids, ['Done: REQ-0109, CSV, JSON.']);
});

/** A tick box as the browser holds it while it has focus. */
function focusedBox(bar, doc, n) {
  const box = { dataset: { barOption: String(n) }, focused: 0, focus() { this.focused += 1; },
    matches: (sel) => sel === '[data-bar-option][role="checkbox"]' };
  doc.activeElement = box;
  bar.focused = true;
  bar.querySelector = (sel) => (sel === `[data-bar-option="${n}"]` ? box : null);
  return box;
}

test('a repaint between two ticks keeps the ticks and puts the keyboard back on the same box', () => {
  const { bar, doc, api, pick } = load({ card: SEVERAL });
  pick(2);
  const box = focusedBox(bar, doc, 2);
  api.paintBar();
  assert.equal(box.focused, 1, 'the repaint took the keyboard from the tick box');
  assert.deepEqual(ticks(api), [2]);
  // Space on that box presses it: the same option is unticked.
  pick(box.dataset.barOption);
  assert.deepEqual(ticks(api), []);
});

test('the keyboard does not follow to a box of another question', () => {
  const two = { ...SEVERAL, card_id: 'm2', options: [], parts: [
    { title: 'A?', options: ['a', 'b'], several: true }, { title: 'B?', options: ['c', 'd'], several: true }] };
  const { bar, doc, api, key } = load({ card: two });
  const box = focusedBox(bar, doc, 1);
  key(bar, 'ArrowDown');
  assert.equal(api.barState.draft.part, 1);
  assert.equal(box.focused, 0);
});

test('Later, and another card and back, leave nothing ticked', async () => {
  const other = { ...SEVERAL, card_id: 'm3' };
  const { bar, calls, api, key } = load({ card: SEVERAL });
  api.barState.cards = [SEVERAL, other];
  key(bar, '1');
  key(bar, 'j');
  key(bar, 'k');
  assert.deepEqual(ticks(api), []);
  key(bar, '1');
  key(bar, 'l');
  await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(calls.at(-1))), ['answer', { card_id: 'm1', verb: 'later' }]);
  assert.deepEqual(ticks(api), []);
});

test('the open preview is asked with the ticks', async () => {
  const { bar, calls, key, timers } = load({ card: SEVERAL });
  key(bar, '2');
  key(bar, 'w');
  await timers.at(-1).fn();
  assert.deepEqual(JSON.parse(JSON.stringify(calls.filter((c) => c[0] === 'preview').at(-1)[1])),
    { card_id: 'm1', verb: 'accept', options: [2] });
});

test('ticking an option that asks for a note sends the keyboard to the note box; unticking does not', async () => {
  const card = { ...SEVERAL, options: ['CSV', 'Other, say which in the note box'] };
  const { api, pick } = load({ card });
  pick(1);
  assert.equal(api.barState.noteFocus, false);
  pick(2);
  assert.equal(api.barState.noteFocus, true, 'the keyboard did not go to the note box');
  api.barState.noteFocus = false;
  pick(2);
  assert.equal(api.barState.noteFocus, false, 'unticking sent the keyboard to the note box');
});

// ---- ⌘⏎ with the keyboard on the bar (TASK-0862) ----------------------------

/** A keydown on the bar; says whether the bar took it from a focused button. */
function press(bar, mods) {
  let prevented = false;
  const e = { key: 'Enter', target: { matches: () => false }, preventDefault() { prevented = true; },
    metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, repeat: false, ...mods };
  for (const fn of bar.listeners.keydown) fn(e);
  return prevented;
}
const sent = (calls) => JSON.parse(JSON.stringify(calls));

test('⌘⏎ and Ctrl+⏎ on the bar or an option accept the card once', async () => {
  for (const mods of [{ metaKey: true }, { ctrlKey: true }]) {
    const { bar, calls } = load();
    assert.match(bar.innerHTML, /<kbd>⌘⏎<\/kbd> accept/);
    assert.equal(press(bar, mods), true, 'a focused button would be pressed as well');
    assert.equal(press(bar, mods), true);
    await settle();
    assert.deepEqual(sent(calls), [['answer', { card_id: 'c1', verb: 'accept' }]]);
  }
});

test('⌘⏎ does nothing while Accept is off, and ticks no option', async () => {
  const { bar, calls, api, key } = load({ card: SEVERAL });
  assert.equal(press(bar, { metaKey: true }), true, 'the focused option would be ticked');
  await settle();
  assert.deepEqual(calls, []);
  key(bar, '2');
  press(bar, { metaKey: true });
  await settle();
  assert.deepEqual(sent(calls), [['answer', { card_id: 'm1', verb: 'accept', options: [2] }]]);
  assert.deepEqual(ticks(api), []);
});

test('a held ⌘⏎ does not answer the next card', async () => {
  const { bar, calls } = load();
  press(bar, { metaKey: true, repeat: true });
  await settle();
  assert.deepEqual(calls, []);
});

test('⌘⏎ leaves alone a card without the hint, a lapsed card, a prompt and a quiet bar', async () => {
  const lapsed = await intoLapsed();
  assert.doesNotMatch(lapsed.bar.innerHTML, /⌘⏎/);
  const plain = load({ card: { card_id: 't1', kind: 'triage', note_id: 'ISS-0001', note_rel: 'issues/ISS-0001.md',
    title: 'Triage?', options: [], asked_by: 'agent' } });
  assert.doesNotMatch(plain.bar.innerHTML, /⌘⏎/);
  const prompt = load({ prompt: true });
  const quiet = load({ cards: [] });
  quiet.api.barState.cards = [];
  for (const t of [lapsed, plain, prompt, quiet]) {
    assert.equal(press(t.bar, { metaKey: true }), false);
    await settle();
    assert.deepEqual(t.calls, []);
  }
});

test('other ⌘ keys pass through the bar untouched', async () => {
  const { bar, calls } = load();
  for (const k of ['a', '1', 'c', 'j', 'l']) assert.equal(press(bar, { key: k, metaKey: true }), false);
  await settle();
  assert.deepEqual(calls, []);
});

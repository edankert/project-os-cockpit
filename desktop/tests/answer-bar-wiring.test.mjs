// The bar's wiring in renderer.js (FEAT-0172, TASK-0759): what the pure
// functions in answer-bar.js cannot show.
//
// Runs the bar block of the built renderer.js against a fake bar element and
// a fake document. Each test fails when one promise breaks:
//
// - the bar's keys act only while the bar has focus: a letter typed anywhere
//   else answers nothing, and ⌘J moves the focus into the bar;
// - a held permission prompt in the open project is shown before any card,
//   and while it is shown `a` approves it rather than accepting the card;
// - with no prompt, `a` accepts the card on screen and a digit picks its
//   option.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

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
function load({ prompt = false, docView = null, cards = null } = {}) {
  const bar = new FakeEl();
  const doc = { listeners: {}, activeElement: null, addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); },
    getElementById: (id) => (id === 'answer-bar' ? bar : null) };
  const calls = [];
  const env = {
    document: doc,
    activeId: 'ws1',
    sidecarBaseUrl: 'http://127.0.0.1:1',
    workspaces: [{ id: 'ws1', name: 'your-puzzle' }],
    phaseListItems: [],
    phaseSitCount: () => 0,
    // The overview queue's hooks live outside the bar's block (FEAT-0177).
    queueAnswered: () => {}, queueDispatch: () => {}, queueFollowWorkspace: () => {}, queuePlaceBar: () => {},
    queueHoldsPage: () => false, queueFocusSelected: () => {}, queueCurrentRows: () => [],
    queueFetchRowCard: async () => null, queueOpenItem: async () => {}, queueOpenRow: () => {}, queueStartPass: async () => {},
    approvalsByWs: new Map(prompt ? [['ws1', [{ approval_id: 'ap1', tool: 'Bash', prompt: 'ls', status: 'open' }]]] : []),
    cockpitApi: { approvals: { answer: async (ws, id, decision) => { calls.push(['prompt', id, decision]); return { ok: true }; } } },
    sidecarPost: async (p, body) => { calls.push(['answer', body]); return { ok: true, json: async () => ({ ok: true }) }; },
    showStatus: () => {}, scheduleHide: () => {}, navigateTo: async () => {}, stripFragment: (s) => s,
    currentRel: 'requirements/REQ-0109.md', docView: docView ?? { querySelectorAll: () => [], prepend() {} }, terminalPane: { hidden: true }, term: null,
    NodeFilter: { SHOW_TEXT: 4 },
    fetch: async () => ({ ok: true, json: async () => ({ cards: cards ?? [], answers: [], lapsed: [] }) }),
  };
  const names = Object.keys(env);
  const run = new Function(...names, `${barSrc}\n${queueSrc}\n${block}\nreturn { barState, paintBar, refreshBarCards, barMarkPassage };`);
  const api = run(...names.map((n) => env[n]));
  const card = { card_id: 'c1', kind: 'question', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
    title: 'Unlimited puzzles?', options: ['Yes', 'No'], asked_by: 'agent' };
  api.barState.cards = [card];
  api.barState.draftFor = 'c1';
  api.paintBar();
  const key = (target, k, mods = {}) => {
    const e = { key: k, target: { matches: () => false }, preventDefault() {}, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...mods };
    for (const fn of target.listeners.keydown ?? []) fn(e);
  };
  return { bar, doc, calls, api, key };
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

test('with no prompt, a digit picks an option and `a` accepts the card on screen', async () => {
  const { bar, calls, api, key } = load();
  assert.match(bar.className, /bar-card/);
  key(bar, '2');
  assert.equal(api.barState.draft.option, 2);
  key(bar, 'a');
  await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['answer', { card_id: 'c1', verb: 'accept', option: 2 }]);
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

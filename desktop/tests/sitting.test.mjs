// A sitting steps through the queue with the side panes hidden (FEAT-0177,
// TASK-0781, DES-0018 round 3 scenario 10).
//
// Runs the bar's and the queue's code from the built files, with a fake
// sidecar and fake navigation (`queue-harness.mjs`). Each test fails when one
// line of TASK-0781's Definition of Done breaks:
//
// - a sitting starts from the quiet bar or the overview;
// - it hides the side panes and shows one item at a time until the queue is
//   empty or Esc is pressed; then the panes return;
// - an issue at triage is answered with the moves the server allows;
// - during a sitting, a permission prompt from any project still appears and
//   can be answered;
// - a three-question group moves on only after the third answer is sent.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { makeWindow, rowCard, cut, PHASES, ITEMS } from './queue-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');
const plain = (x) => JSON.parse(JSON.stringify(x));

/** The moves the server allows at triage, as `card_triage.moves()` serves them. */
const TRIAGE = ['Accept as critical', 'Accept as high', 'Accept as medium', 'Accept as low', 'Defer', 'Decline'];
const AGENT = { card_id: 'a1', kind: 'question', note_id: 'REQ-0041', note_rel: 'x/REQ-0041.md', title: 'Reword criterion 7?', asked_by: 'main', options: ['Yes', 'No'] };

/** A sidecar that files each row's card, the triage card with the server's
 *  moves, and takes every answer, keeping the store's list current. */
function sidecar(w, extra = {}) {
  const cards = { 'ISS-0300': rowCard('ISS-0300', { options: TRIAGE }), ...extra };
  return {
    '/api/cockpit/cards/row': (b) => [200, { ok: true, filed: true, card: cards[b.id] ?? rowCard(b.id) }],
    '/api/cockpit/cards/answer': (b) => {
      const part = w.ref.shown();
      if ((part?.parts ?? []).length && !(b.parts ?? []).every((p) => p.option)) {
        return [400, { ok: false, error: 'answer each one' }];
      }
      w.ref.store([]);
      return [200, { ok: true }];
    },
  };
}

async function sittingWindow(opts = {}) {
  const ref = {};
  const w = await makeWindow({ server: sidecar({ ref }, opts.cards), cards: opts.agent ?? [AGENT], approvals: opts.approvals ?? {} });
  ref.shown = w.shown;
  ref.store = w.store;
  w.store(opts.agent ?? [AGENT]);
  return w;
}

async function answer(w, verb) {
  await w.call(`barAnswer(${JSON.stringify(verb)})`);
  await w.settle();
}

test('a sitting starts from the quiet bar', async () => {
  const w = await sittingWindow({ agent: [] });
  w.call('paintBar()');
  // Four counted rows; REQ-0032 rests for a planned phase and is not owed.
  assert.match(w.bar.innerHTML, /data-bar-act="sit"><kbd>s<\/kbd>Sit through all 4</);
  assert.equal(w.key('s'), true);
  await w.settle();
  assert.ok(w.sitting(), 's in the quiet bar did not start a sitting');
  // Nothing to sit through: no button.
  const bar = await makeWindow({ items: [] });
  bar.call('paintBar()');
  assert.doesNotMatch(bar.bar.innerHTML, /data-bar-act="sit"/);
});

test('a sitting starts from the overview', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  const phaseList = await fs.readFile(path.join(dist, 'phase-list.js'), 'utf-8');
  const events = [];
  class El {
    constructor(tag) { this.tag = tag; this.children = []; this.className = ''; this.dataset = {}; this.style = {}; this.listeners = {}; this.textContent = ''; }
    appendChild(c) { this.children.push(c); return c; }
    append(...cs) { this.children.push(...cs); }
    replaceChildren(...cs) { this.children = cs; }
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
    setAttribute() {}
    all() { return [this, ...this.children.flatMap((c) => (c instanceof El ? c.all() : []))]; }
  }
  const ctx = vm.createContext({
    document: { createElement: (t) => new El(t), createTextNode: (s) => { const n = new El('#text'); n.textContent = s; return n; }, dispatchEvent: (e) => { events.push(e.type); return true; } },
    CustomEvent: class { constructor(type) { this.type = type; } },
    localStorage: { getItem: () => null, setItem() {} },
    navigateTo: () => Promise.resolve(), shortNoteId: (id) => id,
  });
  vm.runInContext(`${completed}\n${phaseList}\n`
    + 'var currentNavMode = "overview"; var activeId = "p1"; var overviewScope = null; var whereShownPhases = new Set(); var currentRel = "~overview"; var scopePlannedOpen = false; var scopeCompletedOpen = false; var phaseListWorkers = []; var phaseListTotal = 4;\n'
    + `var scopePhaseList = ${JSON.stringify(PHASES)}; var phaseListItems = ${JSON.stringify(ITEMS)};\n`
    + 'var wsNavPlaceholder = { hidden: false }; var wsNavContent = document.createElement("div"); var COMPLETED_STATUSES = new Set(["done"]);\n'
    + 'function togglePhaseRow() {}\n'
    + ['isCompletedStatus', 'renderOverviewScopePane', 'buildPhaseListRow', 'buildPhaseListFold', 'buildPhaseWaitRow'].map((n) => cut(renderer, n)).join('\n')
    + '\nrenderOverviewScopePane(); globalThis.pane = wsNavContent;', ctx);
  const btn = ctx.pane.all().find((c) => c.className === 'pl-sit');
  assert.ok(btn, 'the overview offers no sitting');
  assert.equal(btn.textContent, 'Sit through all 4');
  btn.listeners.click[0]();
  assert.deepEqual(events, ['cockpit:queue-sit']);
});

test('a sitting hides the side panes and shows one item at a time until the queue is empty; then the panes return', async () => {
  const w = await sittingWindow();
  await w.call('queueStartPass()');
  await w.settle();
  assert.ok(w.sitting(), 'the side panes are not hidden');
  // The agent's own card first, then the four counted rows in drawn order.
  const seen = [w.shown().card_id];
  assert.match(w.bar.innerHTML, /<b>Sitting<\/b> · 1 of 5/);
  assert.match(w.bar.innerHTML, /Esc ends the sitting · a blocking prompt still reaches you/);
  for (const verb of ['accept', 'accept', 'later', 'accept']) {
    await answer(w, verb);
    seen.push(w.shown()?.card_id);
    assert.ok(w.sitting(), 'the panes came back before the queue was empty');
  }
  assert.deepEqual(seen, ['a1', 'c-REQ-0041', 'c-DES-0017', 'c-ADR-0026', 'c-ISS-0300']);
  await answer(w, 'decline');
  assert.ok(!w.sitting(), 'the side panes did not return');
  assert.equal(w.get('currentRel'), '~overview', 'the sitting did not end where it started');
  assert.match(w.bar.innerHTML, /Sitting over: 4 decided\./);
  // Answered rows leave the list; the one put off with Later stays.
  assert.deepEqual(w.hidden().sort(), ['ADR-0026', 'ISS-0300', 'REQ-0041']);
});

test('Esc ends a sitting part way, and the panes return', async () => {
  const w = await sittingWindow();
  await w.call('queueStartPass()');
  await w.settle();
  await answer(w, 'accept');
  assert.equal(w.key('Escape'), true);
  await w.settle();
  assert.ok(!w.sitting());
  assert.equal(w.get('queueState').pass, null);
  assert.match(w.bar.innerHTML, /Sitting ended: 1 decided\./);
  assert.equal(w.get('currentRel'), '~overview');
});

test('an issue at triage is answered with the moves the server allows', async () => {
  const w = await sittingWindow({ agent: [] });
  await w.call('queueStartPass()');
  await w.settle();
  for (let k = 0; k < 3; k += 1) await answer(w, 'later');
  assert.equal(w.shown().card_id, 'c-ISS-0300');
  for (const [k, label] of TRIAGE.entries()) {
    assert.ok(w.bar.innerHTML.includes(`data-bar-option="${k + 1}"><kbd>${k + 1}</kbd>${label}</button>`), `the bar does not offer ${label}`);
  }
  // Change and Reply stay on a triage card: they move nothing (review of FEAT-0184).
  assert.match(w.bar.innerHTML, /data-bar-answer="change"/, 'a triage card lost Change');
  assert.match(w.bar.innerHTML, /data-bar-answer="reply"/, 'a triage card lost Reply');
  w.key('5');
  await answer(w, 'accept');
  const sent = plain(w.log.posts.filter(([p]) => p === '/api/cockpit/cards/answer').at(-1)[1]);
  assert.deepEqual(sent, { card_id: 'c-ISS-0300', verb: 'accept', option: 5 }, 'Defer was not sent as the server\'s move');
});

test('during a sitting a permission prompt from any project appears and can be answered', async () => {
  const theirs = { approval_id: 'ap2', tool: 'Bash', prompt: 'npm test', status: 'open', session_id: 's2' };
  const w = await sittingWindow({ approvals: { p2: [theirs] } });
  w.call('paintBar()');
  assert.doesNotMatch(w.bar.innerHTML, /npm test/, 'another project\'s prompt is in the bar outside a sitting');
  await w.call('queueStartPass()');
  await w.settle();
  assert.match(w.bar.innerHTML, /<b>Claude in your-trainer<\/b> wants to run/);
  assert.match(w.bar.innerHTML, /npm test/);
  assert.equal(w.key('a'), true);
  await w.settle();
  assert.deepEqual(w.log.answered, [['p2', 'ap2', 'granted']], 'the answer did not go to the prompt\'s own project');
  assert.ok(w.sitting(), 'answering the prompt ended the sitting');
  w.set('approvalsByWs', new Map());
  assert.equal(w.shown().card_id, 'a1', 'the sitting lost its place behind the prompt');
});

test('a three-question group moves on only after the third answer is sent', async () => {
  const group = { ...AGENT, card_id: 'g1', options: [], parts: [{ title: 'One?', options: ['y'] }, { title: 'Two?', options: ['y'] }, { title: 'Three?', options: ['y'] }] };
  const w = await sittingWindow({ agent: [group] });
  await w.call('queueStartPass()');
  await w.settle();
  // A pick stays on its question, for a note; ↓ moves on (2026-11-20).
  w.key('1'); w.key('ArrowDown'); w.key('1'); w.key('ArrowDown');
  assert.match(w.bar.innerHTML, /data-bar-answer="accept" disabled/);
  await answer(w, 'accept');
  assert.equal(w.shown().card_id, 'g1', 'the sitting moved on before the third answer');
  assert.equal(w.get('queueState').pass.at, 0);
  w.key('1');
  await answer(w, 'accept');
  assert.equal(w.get('queueState').pass.at, 1);
  assert.equal(w.shown().card_id, 'c-REQ-0041');
});

// ---- the round-one review's findings (TASK-0791) ---------------------------

test('in a sitting, an answer the sidecar only recorded is not counted as decided, and its row stays', async () => {
  const w = await sittingWindow({ agent: [] });
  w.set('listed', ITEMS);
  await w.call('queueStartPass()');
  await w.settle();
  await answer(w, 'accept');
  assert.equal(w.get('queueState').pass.decided, 0, 'a recorded answer counted as decided');
  assert.deepEqual(w.hidden(), []);
  assert.match(w.bar.innerHTML, /Recorded: REQ-0041, Accept\. It still waits on you\./);
});

test('Esc in a sitting withdraws the open row\'s card', async () => {
  const w = await sittingWindow({ agent: [] });
  await w.call('queueStartPass()');
  await w.settle();
  assert.equal(w.shown().card_id, 'c-REQ-0041');
  w.key('Escape');
  await w.settle();
  assert.deepEqual(plain(w.log.posts.at(-1)), ['/api/cockpit/cards/row/withdraw', { card_id: 'c-REQ-0041' }]);
});

test('Later in a sitting withdraws the row\'s card before the next row\'s card is asked for', async () => {
  const w = await sittingWindow({ agent: [] });
  await w.call('queueStartPass()');
  await w.settle();
  await answer(w, 'later');
  const paths = w.log.posts.map(([p, b]) => `${p} ${b.card_id ?? b.id ?? ''}`);
  assert.deepEqual(paths.slice(-3), [
    '/api/cockpit/cards/answer c-REQ-0041', '/api/cockpit/cards/row/withdraw c-REQ-0041', '/api/cockpit/cards/row DES-0017',
  ]);
  assert.equal(w.shown().card_id, 'c-DES-0017');
});

test('the next row\'s card is asked for only once the withdrawal has been answered', async () => {
  // The sidecar answers requests on threads, so a row's card asked for while
  // the last one is being withdrawn could be handed the card being closed.
  const w = await sittingWindow({ agent: [] });
  await w.call('queueStartPass()');
  await w.settle();
  const post = w.get('sidecarPost');
  const seen = [];
  let withdrawn = false;
  w.set('sidecarPost', async (p, b) => {
    if (p.endsWith('/withdraw')) { await new Promise((r) => setTimeout(r, 5)); withdrawn = true; }
    if (p === '/api/cockpit/cards/row') seen.push(withdrawn);
    return post(p, b);
  });
  await w.call('barAnswer("later")');
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(seen, [true], 'the next row\'s card was asked for before the withdrawal was answered');
});

test('the sentence after sending names every ticked option (FEAT-0190)', async () => {
  const src = await fs.readFile(path.join(dist, 'overview-queue.js'), 'utf-8');
  const said = new Function('barRegisterKind', `${src}\nreturn queueSaidText;`)(() => {});
  const card = { card_id: 'm1', note_id: 'REQ-0109', options: ['CSV: c', 'JSON'] };
  const answers = [{ verb: 'accept', label: 'Accept', key: 'a' }];
  assert.equal(said(card, 'accept', null, answers, ['CSV', 'JSON']), 'Done: REQ-0109, CSV, JSON.');
  assert.equal(said(card, 'accept', 2, answers), 'Done: REQ-0109, JSON.');
});

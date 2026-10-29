// An overview row opens in the bar, and answering returns to the list
// (FEAT-0177, TASK-0780, DES-0018 D10).
//
// Runs the bar's and the queue's code from the built files, with a fake
// sidecar and fake navigation (`queue-harness.mjs`). Each test fails when one
// line of TASK-0780's Definition of Done breaks:
//
// - selecting a row opens its note and puts its card in the bar;
// - answering returns to the overview with that row gone and the next row
//   selected, and the bar names what was sent;
// - Esc returns without answering, and the row is still there;
// - an item with several parts returns only after the last part is sent;
// - an item that came to Edwin where he was keeps him there, and a
//   permission prompt answered from its project card never moves him;
// - while an item is open from a list, the bar's first line says where he
//   came from and that Esc goes back.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { makeWindow, rowCard, cut, ITEMS } from './queue-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

/** A value made inside the window, as a plain one to compare. */
const plain = (x) => JSON.parse(JSON.stringify(x));

const FROM_LINE = '← From the overview · answering brings you back · Esc goes back without answering';

/** A sidecar that files a card for each row and accepts every answer. */
function sidecar(cards = {}) {
  return {
    '/api/cockpit/cards/row': (b) => [200, { ok: true, filed: true, card: cards[b.id] ?? rowCard(b.id) }],
    '/api/cockpit/cards/answer': () => [200, { ok: true }],
  };
}

async function openRow(w, id, navigate = true) {
  w.call(`queueOpenRow(${JSON.stringify(id)}, ${navigate})`);
  await w.settle();
  w.store([w.shown()].filter((c) => c && c.card_id));
}

test('a row\'s click asks for its card before it opens the note, and the selected row is marked', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const phaseList = await fs.readFile(path.join(dist, 'phase-list.js'), 'utf-8');
  const order = [];
  const el = () => ({
    className: '', title: '', dataset: {}, children: [], listeners: {}, textContent: '', type: '',
    appendChild(c) { this.children.push(c); }, addEventListener(t, f) { this.listeners[t] = f; },
  });
  const ctx = vm.createContext({
    document: { createElement: el, dispatchEvent: (e) => { order.push(`event ${e.type} ${e.detail.id}`); return true; } },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    navigateTo: (rel) => { order.push(`open ${rel}`); return Promise.resolve(); },
    shortNoteId: (id) => id,
  });
  vm.runInContext(`${phaseList}\nvar currentRel = "~overview";\n${cut(renderer, 'buildPhaseWaitRow')}\nglobalThis.build = buildPhaseWaitRow;`, ctx);
  const w = { id: 'DES-0017', title: 'Home screen', type: 'design', verb: 'Accept', target: 'x/DES-0017.md', resting: false };
  const row = ctx.build(w);
  row.listeners.click();
  assert.deepEqual(order, ['event cockpit:queue-open DES-0017', 'open x/DES-0017.md']);
  assert.ok(!row.className.includes('is-selected'));
  vm.runInContext('phaseListQueue.selected = "DES-0017";', ctx);
  assert.ok(ctx.build(w).className.includes('is-selected'), 'the selected row is not marked');
  assert.equal(ctx.build(w).dataset.rowId, 'DES-0017');
});

test('selecting a row opens its note and puts its card in the bar', async () => {
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'DES-0017', false);
  assert.deepEqual(plain(w.log.posts[0]), ['/api/cockpit/cards/row', { id: 'DES-0017' }]);
  assert.equal(w.shown().card_id, 'c-DES-0017', 'the row\'s card is not the one in the bar');
  assert.equal(w.list().selected, 'DES-0017');
  assert.deepEqual(w.log.navigated, [], 'the row\'s own click opens the note; the bar does not open it twice');
  assert.match(w.bar.innerHTML, /Accept DES-0017: DES-0017 title/);
  // From the keyboard (Enter on the selected row), the bar opens the note.
  const k = await makeWindow({ server: sidecar() });
  await openRow(k, 'ADR-0026', true);
  assert.deepEqual(k.log.navigated, ['x/ADR-0026.md']);
});

test('answering returns to the overview with the row gone, the next row selected, and what was sent', async () => {
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'DES-0017');
  assert.equal(w.get('currentRel'), 'x/DES-0017.md');
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.equal(w.get('currentRel'), '~overview', 'answering did not go back to the overview');
  assert.ok(w.list().answered.has('DES-0017'), 'the answered row is still on the list');
  assert.deepEqual(plain(w.call('phaseListVisible(phaseListItems).map((i) => i.id)')), ['REQ-0041', 'ADR-0026', 'ISS-0300', 'REQ-0032']);
  assert.equal(w.list().selected, 'ADR-0026', 'the next row is not selected');
  assert.match(w.bar.innerHTML, /Done: DES-0017, Accept\./);
  assert.ok(!w.bar.innerHTML.includes(FROM_LINE), 'the bar still says where he came from');
  // A card arriving now does not take him off the list.
  assert.equal(w.call('queueHoldsPage("~overview")'), true);
});

test('the next row is the one that took the answered row\'s place, or the last', async () => {
  const w = await makeWindow();
  const next = (rows, id) => w.call(`queueNextRow(${JSON.stringify(rows)}, ${JSON.stringify(id)})`);
  assert.equal(next(['a', 'b', 'c'], 'b'), 'c');
  assert.equal(next(['a', 'b', 'c'], 'c'), 'b');
  assert.equal(next(['a'], 'a'), '');
  // The words name the option chosen, when there was one.
  const said = w.call(`queueSaidText(${JSON.stringify(rowCard('ISS-0300', { options: ['Accept as high', 'Defer'] }))}, 'accept', 2, BAR_ANSWERS_DEFAULT)`);
  assert.equal(said, 'Done: ISS-0300, Defer.');
});

test('Esc returns to the overview without answering, and the row is still there', async () => {
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'ADR-0026');
  assert.equal(w.key('Escape'), true, 'Esc was not the bar\'s to handle');
  await w.settle();
  assert.equal(w.get('currentRel'), '~overview');
  assert.equal(w.list().answered.size, 0, 'Esc took the row off the list');
  assert.equal(w.list().selected, 'ADR-0026', 'the row Edwin left is not selected');
  assert.ok(!w.log.posts.some(([p]) => p === '/api/cockpit/cards/answer'), 'Esc sent an answer');
  // With nothing opened from a list, Esc is not the queue's.
  assert.equal(w.key('Escape'), false);
});

test('an item with several parts goes back only once the last part is sent', async () => {
  const parts = [{ title: 'One?', options: ['y', 'n'] }, { title: 'Two?', options: ['y', 'n'] }, { title: 'Three?', options: ['y', 'n'] }];
  const server = sidecar({ 'REQ-0041': rowCard('REQ-0041', { parts }) });
  // The store's rule (tests/test_cards.py): every part needs an answer.
  server['/api/cockpit/cards/answer'] = (b) => ((b.parts ?? []).every((p) => p.option)
    ? [200, { ok: true }] : [400, { ok: false, error: 'this card asks 3 questions; answer each one' }]);
  const w = await makeWindow({ server });
  await openRow(w, 'REQ-0041');
  w.key('1'); w.key('2');
  assert.match(w.bar.innerHTML, /data-bar-answer="accept" disabled/, 'Accept is offered before the third answer');
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.equal(w.get('currentRel'), 'x/REQ-0041.md', 'it went back before the last part was sent');
  assert.equal(w.list().answered.size, 0);
  w.key('1');
  assert.doesNotMatch(w.bar.innerHTML, /data-bar-answer="accept" disabled/);
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.equal(w.get('currentRel'), '~overview');
  assert.ok(w.list().answered.has('REQ-0041'));
});

test('an item that came to Edwin where he was keeps him there, and a prompt never moves him', async () => {
  const agent = { card_id: 'a1', kind: 'question', note_id: 'REQ-0041', note_rel: 'x/REQ-0041.md', title: 'Reword 7?', asked_by: 'agent', options: ['y'] };
  const w = await makeWindow({ server: sidecar(), cards: [agent] });
  w.set('currentRel', 'x/REQ-0041.md');
  w.store([]);
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.deepEqual(w.log.navigated, [], 'answering an agent\'s card moved him');
  assert.equal(w.list().answered.size, 0);

  const prompt = { approval_id: 'ap1', tool: 'Bash', prompt: 'ls', status: 'open', session_id: 's' };
  const p = await makeWindow({ server: sidecar(), approvals: { p1: [prompt] } });
  await openRow(p, 'ADR-0026');
  const before = p.log.navigated.slice();
  await p.call('barAnswerPrompt("granted")');
  await p.call('answerApproval("p1", { approval_id: "ap1", tool: "Bash" }, "denied", [])');
  await p.settle();
  assert.deepEqual(p.log.answered, [['p1', 'ap1', 'granted'], ['p1', 'ap1', 'denied']]);
  assert.deepEqual(p.log.navigated, before, 'answering a prompt moved him');
  assert.equal(p.get('queueState').from.rowId, 'ADR-0026', 'the item open from the list was dropped');
  p.set('approvalsByWs', new Map());
  assert.equal(p.shown().card_id, 'c-ADR-0026', 'the open item is not back in the bar after the prompt');
});

test('while an item is open from the list, the bar\'s first line says where he came from and that Esc goes back', async () => {
  const w = await makeWindow({ server: sidecar() });
  w.call('paintBar()');
  assert.ok(!w.bar.innerHTML.includes(FROM_LINE));
  await openRow(w, 'ISS-0300');
  w.call('paintBar()');
  assert.ok(w.bar.innerHTML.startsWith(`<div class="bar-from">${FROM_LINE}</div>`), w.bar.innerHTML.slice(0, 160));
});

test('a row no card answers offers Later only, and Later goes back with the row kept', async () => {
  const only = { card_id: '', kind: 'row', note_id: 'ISS-0300', note_rel: '~review', title: 'Review ISS-0300', asked_by: 'the overview' };
  const w = await makeWindow({ server: sidecar({ 'ISS-0300': only }) });
  await openRow(w, 'ISS-0300');
  assert.match(w.bar.innerHTML, /data-bar-answer="later"/);
  assert.doesNotMatch(w.bar.innerHTML, /data-bar-answer="accept"/, 'a row no card answers offers Accept');
  w.key('a');
  await w.settle();
  assert.equal(w.get('currentRel'), '~review', 'Accept did something on a Later-only card');
  w.key('l');
  await w.settle();
  assert.equal(w.get('currentRel'), '~overview');
  assert.equal(w.list().answered.size, 0, 'Later took the row off the list');
  assert.equal(w.list().selected, 'REQ-0032', 'the row after it is not selected');
  assert.ok(!w.log.posts.some(([p]) => p === '/api/cockpit/cards/answer'), 'a card that is not filed was answered');
  assert.deepEqual(ITEMS.map((i) => i.id).slice(-2), ['ISS-0300', 'REQ-0032']);
});

test('answering another card while a row is open does not go back to the list', async () => {
  const agent = { card_id: 'a1', kind: 'question', note_id: 'REQ-0041', note_rel: 'x/REQ-0041.md', title: 'Reword 7?', asked_by: 'agent', options: ['y'] };
  const w = await makeWindow({ server: sidecar(), cards: [agent] });
  await openRow(w, 'ADR-0026');
  const fx = w.call(`queueDispatch({ type: 'answered', card: ${JSON.stringify(agent)}, verb: 'accept', said: 'Done: REQ-0041, Accept.' })`);
  assert.equal(fx.handled, false);
  assert.equal(fx.go, '');
  assert.equal(w.get('queueState').from.rowId, 'ADR-0026', 'the row open from the list was forgotten');
  assert.equal(w.list().answered.size, 0);
});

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
  assert.ok(w.hidden().includes('DES-0017'), 'the answered row is still on the list');
  assert.deepEqual(plain(w.call('phaseListVisible(phaseListItems, "p1").map((i) => i.id)')), ['REQ-0041', 'ADR-0026', 'ISS-0300', 'REQ-0032']);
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
  assert.equal(w.hidden().length, 0, 'Esc took the row off the list');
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
  // A pick stays on its question, for a note; ↓ moves on (2026-11-20).
  w.key('1'); w.key('ArrowDown'); w.key('2'); w.key('ArrowDown');
  assert.match(w.bar.innerHTML, /data-bar-answer="accept" disabled/, 'Accept is offered before the third answer');
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.equal(w.get('currentRel'), 'x/REQ-0041.md', 'it went back before the last part was sent');
  assert.equal(w.hidden().length, 0);
  w.key('1');
  assert.doesNotMatch(w.bar.innerHTML, /data-bar-answer="accept" disabled/);
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.equal(w.get('currentRel'), '~overview');
  assert.ok(w.hidden().includes('REQ-0041'));
});

test('an item that came to Edwin where he was keeps him there, and a prompt never moves him', async () => {
  const agent = { card_id: 'a1', kind: 'question', note_id: 'REQ-0041', note_rel: 'x/REQ-0041.md', title: 'Reword 7?', asked_by: 'agent', options: ['y'] };
  const w = await makeWindow({ server: sidecar(), cards: [agent] });
  w.set('currentRel', 'x/REQ-0041.md');
  w.store([]);
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.deepEqual(w.log.navigated, [], 'answering an agent\'s card moved him');
  assert.equal(w.hidden().length, 0);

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
  assert.equal(w.hidden().length, 0, 'Later took the row off the list');
  // ISS-0300 is the last counted row. REQ-0032 after it rests under a
  // planned phase and is not owed, so Later leaves ISS-0300 selected, as
  // "Sit through all N" counts (TASK-0791, finding 7).
  assert.equal(w.list().selected, 'ISS-0300', 'Later stepped to a row that is not counted');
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
  assert.equal(w.hidden().length, 0);
});

// ---- the round-one review's findings (TASK-0791) ---------------------------

test('a row answered in one project is not hidden in another that has the same ID', async () => {
  // Finding 1: fleet repos share IDs, so the answered rows are per project.
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'DES-0017');
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.deepEqual(w.hidden('p1'), ['DES-0017']);
  // The other project lists its own DES-0017.
  w.set('activeId', 'p2');
  w.call('queueFollowWorkspace("p2")');
  assert.deepEqual(w.hidden('p2'), [], 'p1\'s answer hides a row in p2');
  assert.ok(plain(w.call('phaseListVisible(phaseListItems, "p2").map((i) => i.id)')).includes('DES-0017'),
    'p2\'s DES-0017 is not drawn');
  assert.equal(w.call('phaseSitCount(phaseListItems, "p2")'), 4, 'p2\'s sitting count lost the row p1 answered');
  assert.equal(w.call('phaseSitCount(phaseListItems, "p1")'), 3);
});

test('the next overview payload settles a hidden row: a row the sidecar still lists comes back', async () => {
  // Finding 1, second half: an entry answered before a payload was asked
  // for is settled by it; one answered after it waits for the next.
  const w = await makeWindow({ server: sidecar() });
  w.call('phaseListHide("p1", "ADR-0026")');
  const since = w.call('phaseListQueue.tick');
  w.call('phaseListHide("p1", "ISS-0300")');
  assert.equal(w.call(`phaseListSettle("p1", ${since})`), true);
  assert.deepEqual(w.hidden('p1'), ['ISS-0300'], 'a payload fetched before the answer settled it');
  // Through the badges' own refresh: the sidecar still lists ISS-0300.
  w.set('listed', ITEMS);
  await w.call('refreshObligationBadges()');
  assert.deepEqual(w.hidden('p1'), [], 'the row the sidecar still lists stays hidden');
  assert.ok(plain(w.call('phaseListVisible(phaseListItems, "p1").map((i) => i.id)')).includes('ISS-0300'));
});

test('an answer the sidecar recorded without deciding the item leaves its row, and the bar says it still waits', async () => {
  // Finding 2: Accept on a feature at review records a verdict and moves no
  // status; the overview still lists it after the answer.
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'DES-0017');
  w.set('listed', ITEMS);
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.equal(w.get('currentRel'), '~overview', 'the answer did not go back to the list');
  assert.deepEqual(w.hidden(), [], 'a row the sidecar still lists was taken off the list');
  // The counts are fetched again after the answer, as after a status-row
  // change (TASK-0805): the badges and the left pane's total follow them.
  assert.equal(w.get('phaseListTotal'), 5, 'the counts were not fetched again after the answer');
  assert.match(w.bar.innerHTML, /Recorded: DES-0017, Accept\. It still waits on you\./);
  assert.doesNotMatch(w.bar.innerHTML, /Done: DES-0017/);
  assert.equal(w.list().selected, 'ADR-0026', 'the row after it is not selected');
  // Decided: the sidecar no longer lists it, and the row goes.
  const d = await makeWindow({ server: sidecar() });
  await openRow(d, 'DES-0017');
  d.set('listed', ITEMS.filter((i) => i.id !== 'DES-0017'));
  await d.call('barAnswer("accept")');
  await d.settle();
  // The refetched list no longer has the row, so the bar's own hide is
  // settled and the row stays gone (TASK-0805).
  assert.deepEqual(plain(d.call('phaseListVisible(phaseListItems, "p1").map((i) => i.id)')), ['REQ-0041', 'ADR-0026', 'ISS-0300', 'REQ-0032']);
  assert.deepEqual(d.hidden(), [], 'the answered row was not settled by the refetched list');
  assert.equal(d.get('phaseListTotal'), 4, 'the total still counts the answered row');
  assert.match(d.bar.innerHTML, /Done: DES-0017, Accept\./);
});

test('a badge\'s Needs you list opens its rows in the bar, names itself, and answering returns to it', async () => {
  // Finding 3: a view's Needs you list is the rows its badge counts.
  const w = await makeWindow({ server: sidecar() });
  w.set('currentNavMode', 'issues');
  w.set('currentRel', '~issues');
  const listeners = [];
  const li = (id) => ({ dataset: { id }, classList: { toggle() {} } });
  const section = {
    querySelectorAll: () => [li('ISS-0300'), li('ADR-0026')],
    addEventListener: (type, f, capture) => listeners.push([type, f, capture]),
  };
  w.call('queueWireList')(section, w.call('queueListName("issues")'), ['ISS-0300', 'ADR-0026']);
  assert.equal(listeners.length, 1);
  assert.equal(listeners[0][2], true, 'the card must be asked for before the row\'s own click opens the note');
  const click = (target) => listeners[0][1]({ target });
  // A row's button (Walk ▸) is not an open.
  click({ closest: (sel) => (sel === 'button' ? {} : null) });
  assert.equal(w.get('queueState').from, null, 'a button on the row opened the row');
  click({ closest: (sel) => (sel === 'li[data-id]' ? { dataset: { id: 'ISS-0300' } } : null) });
  await w.settle();
  w.store([w.shown()]);
  assert.equal(w.shown().card_id, 'c-ISS-0300');
  w.call('paintBar()');
  assert.ok(w.bar.innerHTML.startsWith('<div class="bar-from">← From Needs you on Issues · answering brings you back'),
    w.bar.innerHTML.slice(0, 120));
  w.set('currentRel', 'x/ISS-0300.md');
  const loads = w.log.navLoads;
  await w.call('barAnswer("decline")');
  await w.settle();
  assert.equal(w.get('currentRel'), '~issues', 'answering did not go back to the Issues page');
  assert.equal(w.list().selected, 'ADR-0026', 'the next row of the Needs you list is not selected');
  assert.ok(w.log.navLoads > loads, 'the Needs you list was not drawn again without the answered row');
  assert.deepEqual(w.hidden(), ['ISS-0300']);
  // Enter on the selected row opens it from the same list.
  assert.deepEqual(plain(w.call('queueListHere()')), { name: 'Needs you on Issues', ids: ['ISS-0300', 'ADR-0026'] });
});

test('the quiet bar\'s count button opens its first item in the bar and names the button', async () => {
  // Finding 3: "Approve 1" in the quiet bar is a count of what waits.
  const w = await makeWindow({ server: sidecar() });
  w.call('barOnClick')({ target: { closest: (sel) => (sel === '[data-bar-start]' ? { dataset: { barStart: 'Approve' } } : null) }, preventDefault() {} });
  await w.settle();
  assert.equal(w.shown().card_id, 'c-REQ-0041', 'the count button did not put its item in the bar');
  assert.deepEqual(w.log.navigated, ['x/REQ-0041.md']);
  w.call('paintBar()');
  assert.match(w.bar.innerHTML, /← From the bar's Approve button · answering brings you back/);
  // REQ-0032 is approved too, but rests for a planned phase: not counted.
  assert.deepEqual(plain(w.get('queueState').from.rows), ['REQ-0041']);
});

test('Esc withdraws the row\'s card and writes nothing, and an agent\'s card is never withdrawn', async () => {
  // Finding 4: a row's card left unanswered does not stay open in the store.
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'ADR-0026');
  w.key('Escape');
  await w.settle();
  assert.deepEqual(plain(w.log.posts.at(-1)), ['/api/cockpit/cards/row/withdraw', { card_id: 'c-ADR-0026' }]);
  assert.ok(!w.log.posts.some(([p]) => p === '/api/cockpit/cards/answer'));
  // Opening another row while one is open leaves the first: withdrawn.
  await openRow(w, 'ADR-0026');
  await openRow(w, 'ISS-0300');
  const withdrawn = () => plain(w.log.posts).filter(([p]) => p === '/api/cockpit/cards/row/withdraw').map(([, b]) => b.card_id);
  assert.deepEqual(withdrawn(), ['c-ADR-0026', 'c-ADR-0026'], 'the row left for another was not withdrawn');
  // Opening the same row again keeps its card.
  const before = w.log.posts.filter(([p]) => p.endsWith('/withdraw')).length;
  await openRow(w, 'ISS-0300');
  assert.equal(w.log.posts.filter(([p]) => p.endsWith('/withdraw')).length, before, 'reopening a row withdrew its own card');
  // An agent's card is not the overview's to withdraw.
  const agent = { card_id: 'a1', kind: 'question', note_id: 'REQ-0041', note_rel: 'x/REQ-0041.md', title: 'Reword 7?', asked_by: 'agent', options: ['y'] };
  assert.equal(w.call(`queueRowCardId(${JSON.stringify(agent)})`), '');
});

test('Later on a row\'s card withdraws it after the answer, and the row stays', async () => {
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'ADR-0026');
  await w.call('barAnswer("later")');
  await w.settle();
  const paths = w.log.posts.map(([p]) => p);
  assert.deepEqual(paths.slice(-2), ['/api/cockpit/cards/answer', '/api/cockpit/cards/row/withdraw']);
  assert.deepEqual(w.hidden(), []);
  assert.equal(w.list().selected, 'ISS-0300');
});

test('a return selects among the counted rows, as "Sit through all N" counts them', async () => {
  // Finding 7: REQ-0032 rests under a planned phase and is never selected.
  const w = await makeWindow({ server: sidecar() });
  await openRow(w, 'ISS-0300');
  assert.deepEqual(plain(w.get('queueState').from.rows), ['REQ-0041', 'DES-0017', 'ADR-0026', 'ISS-0300']);
  await w.call('barAnswer("accept")');
  await w.settle();
  assert.equal(w.list().selected, 'ADR-0026', 'the answered last row selected a resting row');
  // A resting row opened on purpose is in its own list, so Later keeps it.
  const r = await makeWindow({ server: sidecar() });
  await openRow(r, 'REQ-0032');
  assert.deepEqual(plain(r.get('queueState').from.rows), ['REQ-0041', 'DES-0017', 'ADR-0026', 'ISS-0300', 'REQ-0032']);
});

test('a quiet bar drawn before the overview\'s rows arrive offers their count buttons once they do', async () => {
  // TASK-0798, found walking TST-0114 step 1 in the harness: the overview
  // offered "Sit through all 6" while the quiet bar offered nothing.
  const w = await makeWindow({ items: [] });
  w.call('paintBar()');
  assert.doesNotMatch(w.bar.innerHTML, /data-bar-start/);
  w.set('listed', ITEMS);
  await w.call('refreshObligationBadges()');
  assert.match(w.bar.innerHTML, /data-bar-start="Approve"><b>1<\/b> to approve</, 'the bar was not drawn again when the rows arrived');
  assert.match(w.bar.innerHTML, /Sit through all 4/);
});

test('the quiet bar\'s count buttons leave out the rows answered from the bar, as the sitting\'s count does', async () => {
  // TASK-0798, found walking TST-0112 steps 10 and 11: "Triage 3 / Accept 2"
  // beside "Sit through all 4", and beside "Nothing waits on you" at the end.
  const w = await makeWindow();
  w.call('phaseListHide("p1", "DES-0017")');
  w.call('paintBar()');
  assert.match(w.bar.innerHTML, /Sit through all 3/);
  assert.doesNotMatch(w.bar.innerHTML, /data-bar-start="Accept"/, 'a row answered from the bar is still counted');
  assert.match(w.bar.innerHTML, /data-bar-start="Approve"><b>1<\/b> to approve</);
});

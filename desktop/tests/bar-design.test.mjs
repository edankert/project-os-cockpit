// The `design` card in the bar (FEAT-0174, TASK-0772), and the `accept` card
// for a whole item (TASK-0771).
//
// Runs the built answer-bar.js, bar-design.js and bar-item.js the way the
// renderer loads them. Each test fails when one promise breaks:
//
// - a design card opens its round's page in the viewer, never its note;
// - the bar shows the boards, the chosen one, the number of comments and Send;
// - a click on a board chooses it and opens a comment for it; Enter pins a
//   numbered comment to that board; a number key chooses; Escape closes;
// - Send carries the chosen board and every comment, with its board;
// - an item card offers its own moves (Defer) beside the five answers, and a
//   picked move goes with Accept; a feature at review is not declined.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let bar;
before(async () => {
  const read = (f) => fs.readFile(path.join(dist, f), 'utf-8');   // fail loudly rather than skip
  const [src, design, item] = await Promise.all([read('answer-bar.js'), read('bar-design.js'), read('bar-item.js')]);
  bar = new Function(`${src}\n${design}\n${item}\nreturn { barCardHtml, barEmptyDraft, barKind, barAnswerBody, BAR_ANSWERS_DEFAULT };`)();
});

const round = {
  card_id: 'd1', kind: 'design', note_id: 'DES-0042', note_rel: 'designs/DES-0042.md',
  title: 'Round 2: where the bar sits', asked_by: 'agent',
  payload: { page: 'designs/DES-0042-round-2.html', boards: ['A — one line', 'B — a card that grows', 'C — a drawer'] },
};
const el = (dataset) => ({ dataset });
const labels = (html) => [...html.matchAll(/data-bar-answer="(\w+)"><kbd>\w<\/kbd>([^<]+)</g)].map((m) => `${m[1]}:${m[2]}`);

test('a design card opens its round page in the viewer, not its note', () => {
  assert.equal(bar.barKind(round).opens(round), '~view/designs/DES-0042-round-2.html');
  assert.equal(bar.barKind({ ...round, payload: {} }).opens({ ...round, payload: {} }), '', 'no page: its note');
});

test('the bar shows the boards, the chosen one, the comment count and Send', () => {
  const d0 = bar.barEmptyDraft(round);
  let html = bar.barCardHtml(round, 0, 1, d0);
  assert.match(html, /data-board="1"[^>]*><kbd>1<\/kbd>A — one line/);
  assert.match(html, /data-board="3"[^>]*><kbd>3<\/kbd>C — a drawer/);
  assert.match(html, /No board chosen yet · 0 comments/);
  assert.deepEqual(labels(html), ['accept:Send', 'change:Change', 'decline:Decline', 'later:Later']);
  const k = bar.barKind(round);
  const d1 = k.key(round, d0, '2');
  html = bar.barCardHtml(round, 0, 1, d1);
  assert.match(html, /Board <b>B — a card that grows<\/b> chosen · 0 comments/);
  assert.match(html, /bar-board sel" data-bar-kind="choose" data-board="2"/);
  assert.equal(k.key(round, d1, '2').extra.board, 2, 'the same number again keeps it chosen');
  assert.equal(k.key(round, d1, '3').extra.board, 3, 'another number moves the choice');
  assert.equal(k.key(round, d0, '4'), null, 'a board the round does not have');
});

test('commenting on a board pins a numbered comment and leaves the chosen board alone', () => {
  const k = bar.barKind(round);
  let d = k.click(round, bar.barEmptyDraft(round), el({ barKind: 'choose', board: '2' }));
  assert.equal(d.extra.board, 2, 'the board button chooses it');
  assert.ok(!d.extra.pin, 'and opens no comment box');
  d = k.click(round, d, el({ barKind: 'board', board: '3' }));
  assert.equal(d.extra.board, 2, 'the Comment button of board C leaves B chosen');
  assert.equal(d.extra.pin, 3);
  let html = bar.barCardHtml(round, 0, 1, d);
  assert.match(html, /<input type="text" class="bar-design-text" data-bar-kind-text value="" placeholder="Comment 1 on board C — a drawer">/);
  d = k.key(round, { ...d, extra: { ...d.extra, text: 'Closer to the terminal.' } }, 'Enter');
  d = k.click(round, d, el({ barKind: 'board', board: '1' }));
  assert.equal(d.extra.board, 2, 'commenting on A leaves B chosen too');
  d = k.key(round, { ...d, extra: { ...d.extra, text: '  Keep the quiet line.  ' } }, 'Enter');
  html = bar.barCardHtml(round, 0, 1, d);
  assert.doesNotMatch(html, /data-bar-kind-text/, 'Enter closes the box');
  assert.match(html, /Board <b>B — a card that grows<\/b> chosen · 2 comments/);
  assert.match(html, /<ol class="bar-design-comments"><li><span class="bar-design-on">C — a drawer<\/span> Closer to the terminal\.<\/li><li><span class="bar-design-on">A — one line<\/span> Keep the quiet line\.<\/li><\/ol>/);
  assert.match(html, /data-board="3"[^>]*>.*?<span class="bar-board-n">1<\/span>/);
  assert.equal(k.click(round, d, el({ barKind: 'board', board: '9' })), null, 'a board the round does not have');
});

test('either order of choosing and commenting leaves Send able to go', () => {
  const k = bar.barKind(round);
  // Comment first, choose after: the choice is the last one made, not the last commented.
  let d = k.click(round, bar.barEmptyDraft(round), el({ barKind: 'board', board: '1' }));
  d = k.key(round, { ...d, extra: { ...d.extra, text: 'x' } }, 'Enter');
  assert.equal(d.extra.board ?? 0, 0, 'commenting alone chooses nothing');
  d = k.key(round, d, '2');
  d = k.key(round, d, '2');
  assert.equal(d.extra.board, 2, 'pressing the chosen number again does not unchoose it');
  assert.equal(JSON.parse(JSON.stringify(bar.barAnswerBody(round, d, 'accept'))).payload.board, 2);
});

test('p pins to the chosen board, Escape closes the box, and an empty comment pins nothing', () => {
  const k = bar.barKind(round);
  const d0 = bar.barEmptyDraft(round);
  assert.equal(k.key(round, d0, 'p'), null, 'no board chosen, nothing to pin to');
  let d = k.key(round, k.key(round, d0, '2'), 'p');
  assert.equal(d.extra.pin, 2);
  assert.equal(k.key(round, d, 'Escape').extra.pin, 0);
  d = k.key(round, { ...d, extra: { ...d.extra, text: '   ' } }, 'Enter');
  assert.deepEqual(d.extra.comments ?? [], []);
  assert.equal(k.key(round, d0, 'Escape'), null, 'Escape with no box is the bar\'s');
});

test('Send carries the chosen board and every comment with its board', () => {
  const draft = { ...bar.barEmptyDraft(round), extra: { board: 2, comments: [{ board: 2, text: 'x' }, { board: 1, text: 'y' }] } };
  assert.deepEqual(JSON.parse(JSON.stringify(bar.barAnswerBody(round, draft, 'accept'))),
    { card_id: 'd1', verb: 'accept', payload: { board: 2, comments: [{ board: 2, text: 'x' }, { board: 1, text: 'y' }] } });
  assert.equal(bar.barAnswerBody(round, draft, 'decline').payload, undefined);
  const none = bar.barAnswerBody(round, { ...bar.barEmptyDraft(round), text: 'Another round.' }, 'change');
  assert.deepEqual(JSON.parse(JSON.stringify(none.payload)), { board: null, comments: [] });
});

const issue = {
  card_id: 'i1', kind: 'accept', note_id: 'ISS-0301', note_rel: 'issues/ISS-0301.md', title: 'Triage ISS-0301', asked_by: 'agent',
  payload: { type: 'issue', status: 'triage', review: false, moves: [
    { verb: 'Accept', to: 'open', answer: 'accept' }, { verb: 'Defer', to: 'deferred', answer: 'option' },
    { verb: 'Decline', to: 'declined', answer: 'decline', confirm: true }] },
};

test('an item card shows what each answer does and offers its own moves', () => {
  const d0 = bar.barEmptyDraft(issue);
  const html = bar.barCardHtml(issue, 0, 1, d0);
  assert.match(html, /ISS-0301 is triage\. Accept makes it <b>open<\/b>; Decline makes it <b>declined<\/b>\. Change sends it back with one line\./);
  assert.match(html, /data-bar-kind="move" data-move="Defer"><kbd>1<\/kbd>Defer → deferred/);
  assert.deepEqual(labels(html), ['accept:Accept', 'change:Change', 'decline:Decline', 'later:Later']);
  const k = bar.barKind(issue);
  const picked = k.key(issue, d0, '1');
  assert.deepEqual(labels(bar.barCardHtml(issue, 0, 1, picked))[0], 'accept:Defer', 'Accept is named after the picked move');
  assert.deepEqual(JSON.parse(JSON.stringify(bar.barAnswerBody(issue, picked, 'accept'))),
    { card_id: 'i1', verb: 'accept', payload: { move: 'Defer' } });
  assert.equal(bar.barAnswerBody(issue, picked, 'decline').payload, undefined, 'Decline ignores a picked move');
  assert.equal(k.click(issue, picked, el({ move: 'Defer' })).extra.move, '', 'a second click unpicks it');
  assert.equal(k.key(issue, d0, '2'), null);
});

test('a feature at review is accepted or sent back, never declined', () => {
  const feat = { ...issue, note_id: 'FEAT-0401', payload: { type: 'feature', status: 'review', review: true, moves: [] } };
  const html = bar.barCardHtml(feat, 0, 1, bar.barEmptyDraft(feat));
  assert.match(html, /Accept records your review and asks the agent to close it out/);
  assert.deepEqual(labels(html), ['accept:Accept', 'change:Change', 'later:Later']);
});

test('an item with only its own moves offers no Accept until one is picked', () => {
  const only = { ...issue, payload: { ...issue.payload, moves: [{ verb: 'Defer', to: 'deferred', answer: 'option' }] } };
  const d0 = bar.barEmptyDraft(only);
  let html = bar.barCardHtml(only, 0, 1, d0);
  assert.deepEqual(labels(html), ['change:Change', 'later:Later'], 'Accept would be refused by the server');
  assert.match(html, /Pick a move below to enable Accept/);
  const picked = bar.barKind(only).key(only, d0, '1');
  html = bar.barCardHtml(only, 0, 1, picked);
  assert.deepEqual(labels(html), ['accept:Defer', 'change:Change', 'later:Later']);
  assert.doesNotMatch(html, /Pick a move below/);
  // With a forward move too, Accept needs no pick.
  assert.deepEqual(labels(bar.barCardHtml(issue, 0, 1, bar.barEmptyDraft(issue)))[0], 'accept:Accept');
});

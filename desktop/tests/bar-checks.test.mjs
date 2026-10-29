// The checks card in the bar (FEAT-0175, TASK-0774, DES-0018 round 3,
// scenario 6).
//
// Runs the built answer-bar.js, release-test.js and bar-checks.js together,
// the way the renderer loads them. Each test fails when one promise breaks:
//
// - the bar shows one step of the test at a time, with its expectation and
//   the five results on keys 1 to 5;
// - a pass moves on; every other result asks for one line before it does;
// - the last card lists every result and what Send will write, and Send is
//   offered only there and only when every step has a result;
// - a result is a value picked in a step: the answers are Send, Decline and
//   Later, and nothing but a click declines;
// - the step on screen is highlighted in the test note, and steps with a
//   result are marked with it;
// - the answer carries every step's result, in step order, only when sent;
// - starting a check files a card, shows it and hands the bar the keyboard.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let ctx;
const posts = [];
const statuses = [];
let marked = [];
const bar = new Proxy({}, { get: (_t, name) => vm.runInContext(String(name), ctx) });

before(async () => {
  ctx = vm.createContext({
    console,
    // What renderer.ts provides to the kind at run time.
    sidecarPost: async (p, body) => {
      posts.push({ path: p, body });
      return ctx.__reply;
    },
    refreshBarCards: async () => { ctx.barState.cards = ctx.__cards; },
    barMarkQuote: (_doc, quote) => {
      marked.push(quote);
      return { scrollIntoView() {} };
    },
    showStatus: (text, kind) => statuses.push({ text, kind }),
    scheduleHide: () => {},
    barMove: (step) => { ctx.__moved = step; },
    barEl: () => ({ focus: () => { ctx.__focused = true; } }),
  });
  vm.runInContext('var barState = { cards: [], index: 0 };', ctx);
  for (const file of ['answer-bar.js', 'release-test.js', 'bar-checks.js']) {
    vm.runInContext(await fs.readFile(path.join(dist, file), 'utf-8'), ctx);   // fail loudly rather than skip
  }
});

const plain = (v) => JSON.parse(JSON.stringify(v));

const card = {
  card_id: 'c1', kind: 'checks', note_id: 'TST-0900', note_rel: 'tests/acceptance/TST-0900.md',
  title: 'Check The light turns on', asked_by: 'agent',
  payload: {
    platform: 'ios', test_title: 'The light turns on',
    steps: [
      { n: 1, text: 'Open the `project`.', expected: 'the project opens at once.' },
      { n: 2, text: 'Press the green button.', expected: 'the light turns on.' },
      { n: 3, text: 'Close the window.' },
    ],
  },
};

const ANSWERS = [
  { verb: 'accept', label: 'Accept', key: 'a' }, { verb: 'change', label: 'Change', key: 'c' },
  { verb: 'reply', label: 'Reply', key: 'r' }, { verb: 'decline', label: 'Decline', key: 'd' },
  { verb: 'later', label: 'Later', key: 'l' },
];

const html = (draft, extra = {}) => bar.barCardHtml({ ...card, ...extra }, 0, 1, draft, ANSWERS, false);
const kind = () => bar.barKind(card);
/** What key `k` does: the new draft, or null when the bar handles it. */
const press = (draft, k) => kind().key(card, draft, k);
const fresh = () => bar.barEmptyDraft(card);
const extra = (d) => plain(d.extra);

/** Give every step a result by the keys, with a line where one is owed. */
function walk(results) {
  let d = fresh();
  for (const [key, line] of results) {
    d = press(d, key);
    if (line) d = press({ ...d, text: line }, 'Enter');
  }
  return d;
}

test('the bar shows one step with what to expect and the five results on keys 1 to 5', () => {
  const out = html(fresh());
  assert.match(out, /Step 1 of 3 · results go to the ios ledger/);
  assert.match(out, /<span class="checks-text">Open the project\.<\/span>/, 'the text is as the note shows it, without backticks');
  assert.match(out, /<span>Expect<\/span> the project opens at once\./);
  for (const [k, r, label] of [['1', 'pass', 'Pass'], ['2', 'partial', 'Partial'], ['3', 'fail', 'Fail'],
    ['4', 'blocked', 'Blocked'], ['5', 'na', 'N/A']]) {
    assert.match(out, new RegExp(`data-result="${r}"[^>]*><kbd>${k}</kbd>${label.replace('/', '\\/')}<`));
  }
  assert.doesNotMatch(out, /Step 2/, 'only one step is drawn');
  assert.doesNotMatch(out, /data-bar-option=/, 'the kind draws in place of the options');
});

test('a pass records the step and moves on', () => {
  const d = press(fresh(), '1');
  assert.deepEqual(extra(d).results, { 1: { result: 'pass', reason: '' } });
  assert.equal(extra(d).at, 1);
  assert.match(html(d), /Step 2 of 3/);
  assert.match(html(d), /<span class="checks-text">Press the green button\.<\/span>/);
});

test('every result but a pass asks for one line before it moves on', () => {
  for (const [key, result] of [['2', 'partial'], ['3', 'fail'], ['4', 'blocked'], ['5', 'na']]) {
    const asked = press(fresh(), key);
    assert.equal(extra(asked).asking, result, result);
    assert.equal(extra(asked).at, 0, `${result} stays on the step until it has its line`);
    assert.deepEqual(extra(asked).results ?? {}, {}, 'nothing is recorded yet');
    const out = html(asked);
    assert.match(out, /<textarea class="bar-text" data-bar-text/);
    assert.match(out, new RegExp(`data-act="commit"><kbd>⏎</kbd>Record ${bar.barChecksLabel(result).replace('/', '\\/')}<`));
    // With no words, Enter records nothing.
    assert.equal(extra(press(asked, 'Enter')).at, 0);
    const done = press({ ...asked, text: '  the light   stays dark ' }, 'Enter');
    assert.deepEqual(extra(done).results, { 1: { result, reason: 'the light stays dark' } });
    assert.equal(extra(done).at, 1);
    assert.equal(extra(done).asking, '');
    assert.equal(done.text, '', 'the next step starts with an empty line');
  }
});

test('while a line is being asked for, keys change nothing and Esc cancels', () => {
  const asked = press(fresh(), '3');
  for (const k of ['1', '2', 'a', 'l', 'j', 'b', 'd']) {
    assert.equal(extra(press(asked, k)).asking, 'fail', k);
  }
  const back = press(asked, 'Escape');
  assert.equal(extra(back).asking, '');
  assert.equal(extra(back).at, 0);
});

test('keys: a, c, r and d do nothing while stepping; later and j and k reach the bar', () => {
  const d = fresh();
  for (const k of ['a', 'c', 'r', 'd', '7', '0']) assert.notEqual(press(d, k), null, `${k} is swallowed`);
  for (const k of ['l', 'j', 'k', 'o']) assert.equal(press(d, k), null, `${k} is the bar's`);
});

test('b goes back, and Enter keeps a result the step already has', () => {
  const second = walk([['1']]);
  assert.equal(extra(press(second, 'b')).at, 0);
  assert.equal(extra(press(fresh(), 'b')).at, 0, 'there is nothing before the first step');
  const back = press(second, 'b');
  assert.match(html(back), /Recorded: Pass\./);
  assert.equal(extra(press(back, 'Enter')).at, 1, 'Enter keeps it');
  assert.equal(bar.barChecksState(press(fresh(), 'Enter')).at, 0, 'a step with no result cannot be skipped');
  const redo = press(back, '2');
  assert.equal(extra(redo).asking, 'partial', 'a result picked again replaces the old one');
});

test('Send, Decline and Later are the only answers, and Send comes only on the last card', () => {
  const offered = (d) => plain(kind().answers(card, d, ANSWERS)).map((a) => `${a.key}:${a.label}`);
  assert.deepEqual(offered(fresh()), ['d:Decline', 'l:Later']);
  const done = walk([['1'], ['1'], ['1']]);
  assert.deepEqual(offered(done), ['a:Send', 'd:Decline', 'l:Later']);
  const out = html(done);
  assert.match(out, /data-bar-answer="accept"[^>]*><kbd>a<\/kbd>Send</);
  assert.doesNotMatch(out, /data-bar-answer="change"|data-bar-answer="reply"/);
});

test('the last card lists every result and what Send will write, and says nothing is written yet', () => {
  const d = walk([['1'], ['2', 'light is dim'], ['3', 'window stays']]);
  const out = html(d);
  assert.match(out, /All 3 steps/);
  assert.equal((out.match(/class="checks-row"/g) || []).length, 3);
  assert.match(out, /Open the project\.<\/span><span class="checks-r-chip checks-r-pass">Pass/);
  assert.match(out, /checks-r-partial">Partial<\/span><span class="checks-why">light is dim/);
  assert.match(out, /checks-r-fail">Fail<\/span><span class="checks-why">window stays/);
  assert.match(out, /Nothing is written until you press it\./);
  assert.match(out, /The ios ledger gets one result for TST-0900: <b>Fail<\/b> — step 2: light is dim; step 3: window stays\./);
  assert.match(out, /An issue at triage for step 3, linked to TST-0900\./);
  assert.doesNotMatch(out, /An issue at triage for step 2/, 'only a fail is drafted as an issue');
  assert.match(out, /A line under Decision record in TST-0900/);
});

test('the rolled-up result is the most serious one, and a not-applicable step ranks below a pass', () => {
  const roll = (rows) => plain(bar.barChecksRollUp(card, walk(rows)));
  assert.deepEqual(roll([['1'], ['5', 'not on this phone'], ['1']]), { mark: 'pass', reason: 'step 2: not on this phone' });
  assert.deepEqual(roll([['4', 'no device'], ['2', 'slow'], ['1']]), { mark: 'blocked', reason: 'step 1: no device; step 2: slow' });
  assert.deepEqual(roll([['1'], ['3', 'dark'], ['2', 'dim']]), { mark: 'fail', reason: 'step 2: dark; step 3: dim' });
  // The same pair `roll_up` in card_checks.py makes (tests/test_card_checks.py).
  assert.deepEqual(roll([['1'], ['3', 'dark'], ['1']]), { mark: 'fail', reason: 'step 2: dark' });
});

test('a step on the review card can be reopened by clicking it', () => {
  const done = walk([['1'], ['1'], ['1']]);
  const row = { dataset: { act: 'goto', step: '2' } };
  const reopened = kind().click(card, done, row);
  assert.equal(extra(reopened).at, 1);
  assert.match(html(reopened), /Step 2 of 3/);
  assert.equal(kind().click(card, done, { dataset: { act: 'goto', step: '9' } }), done, 'no such step');
  // Going back from the review card lands on the last step, results kept.
  const last = press(done, 'b');
  assert.equal(extra(last).at, 2);
  assert.equal(Object.keys(extra(last).results).length, 3);
  assert.deepEqual(offeredAfter(last), ['d:Decline', 'l:Later'], 'Send is for the review card');
});
const offeredAfter = (d) => plain(kind().answers(card, d, ANSWERS)).map((a) => `${a.key}:${a.label}`);

test('clicking a result or a button does what its key does', () => {
  const click = (d, dataset) => kind().click(card, d, { dataset });
  assert.equal(extra(click(fresh(), { act: 'pick', result: 'pass' })).at, 1);
  const asked = click(fresh(), { act: 'pick', result: 'fail' });
  assert.equal(extra(asked).asking, 'fail');
  assert.equal(extra(click({ ...asked, text: 'dark' }, { act: 'commit' })).at, 1);
  assert.equal(extra(click(asked, { act: 'cancel' })).asking, '');
  assert.equal(click(fresh(), { act: 'unknown' }), null);
  assert.equal(click(fresh(), { act: 'pick', result: 'excused' }).extra.asking, undefined, 'the bar offers five results');
});

test('nothing is in the answer before Send; Send carries every step in order', () => {
  const d = walk([['1'], ['2', 'light is dim'], ['3', 'window stays']]);
  assert.deepEqual(plain(kind().answerBody(card, d, 'later')), {});
  assert.deepEqual(plain(kind().answerBody(card, d, 'decline')), {});
  const sent = plain(bar.barAnswerBody(card, d, 'accept'));
  assert.equal(sent.card_id, 'c1');
  assert.equal(sent.verb, 'accept');
  assert.deepEqual(sent.payload.results, [
    { n: 1, result: 'pass', reason: '' },
    { n: 2, result: 'partial', reason: 'light is dim' },
    { n: 3, result: 'fail', reason: 'window stays' },
  ]);
  assert.equal(sent.text, undefined, 'the lines are in the results, not in a second place');
  assert.equal(plain(bar.barAnswerBody(card, d, 'decline')).payload, undefined);
});

test('the step on screen is highlighted in the note, and steps with a result are marked', () => {
  marked = [];
  const doc = {
    querySelectorAll: () => ({ forEach: () => {} }),
  };
  const d = walk([['1']]);
  kind().noteShown(doc, card, d);
  assert.deepEqual(marked, ['Open the project.', 'Press the green button.'],
    'step 1 has a result and step 2 is on screen; backticks are not in the rendered note');
  marked = [];
  kind().noteShown(doc, card, walk([['1'], ['1'], ['1']]));
  assert.deepEqual(marked, ['Open the project.', 'Press the green button.', 'Close the window.'],
    'on the review card every step is marked with its result and none is current');
  assert.equal(bar.barChecksQuote('See [[REQ-0109|the requirement]] and [a link](http://x) in **bold**'),
    'See the requirement and a link in bold');
});

test('the line for a result is recorded by Enter and cancelled by Esc, never sent as an answer', () => {
  const clicked = [];
  const stops = [];
  const handlers = {};
  const box = {
    value: 'dark', addEventListener: (_e, fn) => { handlers.keydown = fn; }, focus: () => { box.focused = true; },
    setSelectionRange: () => {},
  };
  const barEl = {
    querySelector: (sel) => sel === 'textarea[data-bar-text]' ? box
      : { click: () => clicked.push(sel) },
  };
  const key = (k) => ({ key: k, preventDefault: () => {}, stopPropagation: () => stops.push(k) });

  kind().mounted(barEl, card, fresh());
  assert.equal(handlers.keydown, undefined, 'no box, no listener');

  kind().mounted(barEl, card, press(fresh(), '3'));
  assert.equal(box.focused, true, 'the box has the keyboard');
  handlers.keydown(key('Enter'));
  handlers.keydown(key('Escape'));
  handlers.keydown(key('x'));
  assert.deepEqual(clicked, ['[data-bar-kind="checks"][data-act="commit"]', '[data-bar-kind="checks"][data-act="cancel"]']);
  assert.deepEqual(stops, ['Enter', 'Escape'], "the bar's own handler for the box (Cmd+Enter sends an answer) never sees them");
});

test('text from the note and from the person is escaped', () => {
  const evil = { ...card, payload: { platform: 'ios<b>', steps: [{ n: 1, text: '<img src=x onerror=alert(1)>', expected: '"><script>' }] } };
  const out = bar.barCardHtml(evil, 0, 1, bar.barEmptyDraft(evil), ANSWERS, false);
  assert.doesNotMatch(out, /<img|<script|ios<b>/);
  const asked = kind().key(evil, bar.barEmptyDraft(evil), '3');
  const typed = { ...asked, text: '<i>x</i>' };
  assert.doesNotMatch(bar.barCardHtml(evil, 0, 1, typed, ANSWERS, false), /<i>x<\/i>/);
});

test('a card with no steps draws as the review card rather than failing', () => {
  const empty = { ...card, payload: { platform: 'ios', steps: [] } };
  assert.doesNotThrow(() => bar.barCardHtml(empty, 0, 1, bar.barEmptyDraft(empty), ANSWERS, false));
});

test('starting a check files the card, shows it in the bar and hands the bar the keyboard', async () => {
  posts.length = 0; statuses.length = 0;
  ctx.__cards = [{ ...card, card_id: 'other' }, card];
  ctx.__reply = { ok: true, status: 200, json: async () => ({ ok: true, card }) };
  ctx.__focused = false; ctx.__moved = undefined;
  await bar.barChecksStart('TST-0900');
  assert.deepEqual(plain(posts), [{ path: '/api/cockpit/cards', body: { kind: 'checks', note: 'TST-0900' } }]);
  assert.equal(ctx.barState.index, 1, 'the card just filed is the one shown');
  assert.equal(ctx.__moved, 0);
  assert.equal(ctx.__focused, true);
  assert.deepEqual(statuses, []);
});

test('starting a check names the platform picked on the checks page, when there is one', async () => {
  posts.length = 0;
  ctx.__cards = [card];
  ctx.__reply = { ok: true, status: 200, json: async () => ({ ok: true, card }) };
  ctx.verdictPlatform = () => 'android';
  try {
    await bar.barChecksStart('TST-0900');
  } finally {
    delete ctx.verdictPlatform;
  }
  assert.deepEqual(plain(posts[0].body), { kind: 'checks', note: 'TST-0900', platform: 'android' });
});

test('a test the sidecar cannot check says why and changes nothing', async () => {
  posts.length = 0; statuses.length = 0;
  ctx.__reply = { ok: false, status: 400, json: async () => ({ ok: false, error: 'TST-0902 has no steps to check' }) };
  ctx.barState.index = 0; ctx.__focused = false;
  await bar.barChecksStart('TST-0902');
  assert.deepEqual(plain(statuses), [{ text: 'TST-0902 has no steps to check', kind: 'error' }]);
  assert.equal(ctx.__focused, false);
});

// An agent's widget in the bar only proposes (FEAT-0176, ADR-0046).
//
// Runs the built answer-bar.js and bar-widget.js the way the renderer loads
// them. Each test fails when one promise breaks:
//
// - the widget is framed from the sidecar's /framed/ route with
//   sandbox="allow-scripts" and no other flag;
// - until a proposal arrives there is no Send, and the row offers Reply,
//   Decline and Later but not Accept or Change;
// - a proposal is taken only from the bar's current widget frame, with a
//   null origin, as text of 1 to 500 characters; anything else is ignored,
//   and a message claiming to be a widget's is logged, at most 20 times;
// - the proposal is drawn as escaped text beside Send, Send stays disabled
//   for half a second after it changes; `a` sends it as Send does, and does
//   nothing until it has settled;
// - Send's answer carries the text shown, and nothing else.
//
// The frame itself, the sidecar and a real click are tested in Electron by
// tests/test_card_widget.py.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');
const BASE = 'http://127.0.0.1:8770';

let w;
const warned = [];
/** The verbs the widget's `a` key sent, through the renderer's barAnswer. */
const sent = [];
before(async () => {
  // fail loudly rather than skip
  const bar = await fs.readFile(path.join(dist, 'answer-bar.js'), 'utf-8');
  const widget = await fs.readFile(path.join(dist, 'bar-widget.js'), 'utf-8');
  const fakeConsole = { warn: (msg) => warned.push(msg) };
  w = new Function('console', 'barAnswer', `let sidecarBaseUrl = ${JSON.stringify(BASE)};\n${bar}\n${widget}\n`
    + 'return { barCardHtml, barAnswerBody, barEmptyDraft, barKind, barWidgetOnMessage, barWidgetSendHtml, '
    + 'barWidgetHeld, BAR_WIDGET_HOLD_MS, BAR_WIDGET_MAX, BAR_WIDGET_LOG_MAX };')(fakeConsole, async (verb) => { sent.push(verb); });
});

const card = {
  card_id: 'w1', kind: 'widget', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
  title: 'Which wording for criterion 7?', asked_by: 'main',
  payload: { widget: 'features/pro/widgets/compare criterion 7.html' },
};

/** A stand-in for the bar with a widget frame in it. */
function barWith(frameCard = 'w1') {
  const contentWindow = { name: 'widget window' };
  const frame = { dataset: { barWidget: frameCard }, contentWindow };
  return { bar: { querySelector: (sel) => (sel.startsWith('iframe') ? frame : null) }, win: contentWindow };
}

const T0 = 1_000_000;
const propose = (text) => ({ cockpitWidget: 1, propose: text });

test('the widget is framed from the sidecar with allow-scripts and no other flag', () => {
  const html = w.barCardHtml(card, 0, 1, w.barEmptyDraft(card));
  const frame = html.match(/<iframe[^>]*>/)?.[0] ?? '';
  assert.match(frame, /sandbox="allow-scripts"/);
  assert.doesNotMatch(frame, /allow-same-origin|allow-forms|allow-popups|allow-modals|allow-top-navigation/);
  assert.match(frame, /data-bar-widget="w1"/);
  assert.match(frame, new RegExp(`src="${BASE}/framed/features/pro/widgets/compare%20criterion%207\\.html"`));
  assert.match(html, /Made by main · sandboxed, cannot send/);
});

test('until a proposal arrives there is no Send, and the row keeps Reply, Decline and Later', () => {
  const html = w.barCardHtml(card, 0, 1, w.barEmptyDraft(card));
  assert.doesNotMatch(html, /data-bar-answer="accept"/, 'no Send before a proposal');
  assert.doesNotMatch(html, /data-bar-answer="change"/);
  for (const verb of ['reply', 'decline', 'later']) assert.match(html, new RegExp(`data-bar-answer="${verb}"`));
  assert.match(html, /Choose in the widget\. A click there only proposes an answer; nothing is sent until you press Send\./);
});

test('a proposal from the bar\'s current widget frame is taken', () => {
  const { bar, win } = barWith();
  const next = w.barWidgetOnMessage({ source: win, origin: 'null', data: propose('Option B: keep "unlimited"') },
    bar, card, w.barEmptyDraft(card), T0);
  assert.equal(next.extra.proposal, 'Option B: keep "unlimited"');
  assert.equal(next.extra.proposedAt, T0);
});

test('a message from anywhere else is ignored, and one claiming to be a widget\'s is logged', () => {
  const { bar, win } = barWith();
  const draft = w.barEmptyDraft(card);
  const before = warned.length;
  // Another frame in the window (the viewer, a design page), with the right shape.
  assert.equal(w.barWidgetOnMessage({ source: { other: 1 }, origin: 'null', data: propose('A') }, bar, card, draft), null);
  // The cockpit's own window, or anything with no source.
  assert.equal(w.barWidgetOnMessage({ source: null, origin: 'null', data: propose('A') }, bar, card, draft), null);
  // The right window but not a sandboxed frame's origin.
  assert.equal(w.barWidgetOnMessage({ source: win, origin: BASE, data: propose('A') }, bar, card, draft), null);
  // A frame left from another card.
  const stale = barWith('w0');
  assert.equal(w.barWidgetOnMessage({ source: stale.win, origin: 'null', data: propose('A') }, stale.bar, card, draft), null);
  // The bar shows something else: a permission prompt, or a question card.
  assert.equal(w.barWidgetOnMessage({ source: win, origin: 'null', data: propose('A') }, bar, null, draft), null);
  assert.equal(w.barWidgetOnMessage({ source: win, origin: 'null', data: propose('A') }, bar, { ...card, kind: 'question' }, draft), null);
  assert.equal(warned.length - before, 6, 'each of these claimed to be a widget and is logged');
  assert.match(warned.at(-1), /ignored: no widget card is on screen \(ADR-0046\)/);
  // Someone else's message, not claiming to be a widget's: ignored silently.
  const quiet = warned.length;
  assert.equal(w.barWidgetOnMessage({ source: { other: 1 }, origin: 'https://x', data: { type: 'resize' } }, bar, card, draft), null);
  assert.equal(warned.length, quiet);
});

test('a proposal is text of 1 to 500 characters, with control and direction characters removed', () => {
  const { bar, win } = barWith();
  const draft = w.barEmptyDraft(card);
  const send = (data) => w.barWidgetOnMessage({ source: win, origin: 'null', data }, bar, card, draft, T0);
  assert.equal(send({ cockpitWidget: 1, propose: 42 }), null);
  assert.equal(send({ cockpitWidget: 1 }), null);
  assert.equal(send({ cockpitWidget: 2, propose: 'A' }), null);
  assert.equal(send({ propose: 'A' }), null, 'from the frame, but not a proposal');
  assert.equal(send('A'), null);
  assert.equal(send(propose('   ')), null);
  assert.equal(send(propose('x'.repeat(w.BAR_WIDGET_MAX + 1))), null);
  assert.equal(send(propose('x'.repeat(w.BAR_WIDGET_MAX))).extra.proposal.length, w.BAR_WIDGET_MAX);
  assert.equal(send(propose('‮evil‬ option\u0007 A\nline two')).extra.proposal, 'evil option A\nline two');
});

test('the proposal is drawn as text beside Send, which is disabled while it has just changed', () => {
  const draft = { ...w.barEmptyDraft(card), extra: { proposal: '<img src=x onerror=alert(1)> B', proposedAt: T0 } };
  const held = w.barWidgetSendHtml(draft, T0 + 100);
  assert.match(held, /data-bar-answer="accept"[^>]* disabled><kbd>a<\/kbd>Send<\/button>/);
  assert.match(held, /&lt;img src=x onerror=alert\(1\)&gt; B/);
  assert.doesNotMatch(held, /<img/);
  const ready = w.barWidgetSendHtml(draft, T0 + w.BAR_WIDGET_HOLD_MS);
  assert.doesNotMatch(ready, /disabled/);
  assert.equal(w.barWidgetHeld(draft, T0 + w.BAR_WIDGET_HOLD_MS - 1), true);
  assert.equal(w.barWidgetHeld(draft, T0 + w.BAR_WIDGET_HOLD_MS), false);
});

test('the a key sends a settled proposal as Send does, and nothing while there is none or it just changed; c is not offered', () => {
  const kind = w.barKind(card);
  const empty = w.barEmptyDraft(card);
  sent.length = 0;
  assert.equal(kind.key(card, empty, 'a'), empty, 'handled: nothing to send');
  const fresh = { ...empty, extra: { proposal: 'B', proposedAt: Date.now() } };
  assert.equal(kind.key(card, fresh, 'a'), fresh, 'handled: the proposal just changed');
  assert.deepEqual(sent, [], 'nothing was sent without a settled proposal');
  const settled = { ...empty, extra: { proposal: 'B', proposedAt: Date.now() - w.BAR_WIDGET_HOLD_MS - 1 } };
  assert.equal(kind.key(card, settled, 'a'), settled, 'handled: the bar must not look for a among the offered answers');
  assert.deepEqual(sent, ['accept'], 'a sends the proposal, as a click on Send does');
  assert.equal(kind.key(card, settled, 'c'), settled);
  assert.equal(kind.key(card, settled, 'r'), null, 'Reply is the bar\'s');
  assert.deepEqual(sent, ['accept']);
});

test('Send answers with the text shown, and Reply with the words typed', () => {
  const draft = { ...w.barEmptyDraft(card), text: '', extra: { proposal: 'Option B', proposedAt: T0 } };
  assert.deepEqual(JSON.parse(JSON.stringify(w.barAnswerBody(card, draft, 'accept'))),
    { card_id: 'w1', verb: 'accept', text: 'Option B' });
  const replying = { ...draft, mode: 'reply', text: 'Neither, ask me tomorrow' };
  assert.deepEqual(JSON.parse(JSON.stringify(w.barAnswerBody(card, replying, 'reply'))),
    { card_id: 'w1', verb: 'reply', text: 'Neither, ask me tomorrow' });
});

test('ignored messages are logged at most 20 times per card', () => {
  const { bar } = barWith();
  const noisy = { ...card, card_id: 'w-noisy' };
  const before = warned.length;
  for (let k = 0; k < 50; k += 1) {
    w.barWidgetOnMessage({ source: { other: k }, origin: 'null', data: propose('A') }, bar, noisy, w.barEmptyDraft(noisy));
  }
  assert.equal(warned.length - before, w.BAR_WIDGET_LOG_MAX);
});

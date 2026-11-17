// The bar above the terminal (FEAT-0172, DES-0018 round 3).
//
// Runs the built answer-bar.js the way the renderer loads it. Each test fails
// when one promise breaks:
//
// - with nothing waiting, the bar is one quiet line naming the project, with
//   one start per verb the waiting rows count, and prompts elsewhere counted;
// - a permission prompt is shown with Approve and Deny, and one Claude stopped
//   waiting for says to answer it in the terminal;
// - a card shows who asks, the note and passage it is about, its options and
//   the five answers with their keys;
// - several questions are answered one at a time, and the answers that need
//   every question stay disabled until each has one;
// - a picked option and the words go into the answer's body;
// - text from an agent is escaped, never drawn as HTML;
// - a card that lapsed into its assumption says so, is counted on the quiet
//   line and offers no Later (FEAT-0178).

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let bar;
before(async () => {
  const src = await fs.readFile(path.join(dist, 'answer-bar.js'), 'utf-8');   // fail loudly rather than skip
  bar = new Function(`${src}\nreturn { barQuietHtml, barPromptHtml, barCardHtml, barAnswerBody, barPick, barStarts, barEmptyDraft, barWhere, barRegisterKind, barKind, barLapsedView,
    barPromptStep, barAnswerEnabled, barOffered, barDueDelay, barQuoteSpans, barAnsweredStatus };`)();
});

const card = {
  card_id: 'c1', kind: 'question', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
  passage: { quote: 'neither ads nor unlimited puzzles' }, title: "Can it say 'unlimited custom puzzles'?",
  options: ['Yes, reword criterion 7', 'No, drop it'], asked_by: 'agent',
};

test('with nothing waiting the bar is one quiet line with what can be started', () => {
  const starts = bar.barStarts([
    { verb: 'Walk', counted: true }, { verb: 'Triage' }, { verb: 'Walk' }, { verb: 'Accept', counted: false },
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(starts)), [{ verb: 'Walk', count: 2 }, { verb: 'Triage', count: 1 }]);
  const html = bar.barQuietHtml('your-puzzle', starts, 2);
  assert.match(html, /Nothing waits on you in your-puzzle\./);
  assert.match(html, /data-bar-start="Walk">Walk 2</);
  assert.match(html, /data-bar-start="Triage">Triage 1</);
  assert.doesNotMatch(html, /Accept/, 'an item the badge does not count is not offered');
  assert.match(html, /2 prompts in other projects/);
  assert.doesNotMatch(bar.barQuietHtml('p', [], 0), /other projects/);
});

test('a permission prompt is answered with Approve or Deny, unless Claude stopped waiting', () => {
  const p = { approval_id: 'ap1', tool: 'Bash', prompt: 'rm -rf build', status: 'open' };
  const html = bar.barPromptHtml(p, 2);
  assert.match(html, /wants to run <span class="bar-tool">Bash/);
  assert.match(html, /data-bar-act="approve"><kbd>a<\/kbd>Approve/);
  assert.match(html, /data-bar-act="deny"><kbd>d<\/kbd>Deny/);
  assert.match(html, /and 2 more waiting/);
  const handed = bar.barPromptHtml({ ...p, status: 'handed-to-terminal' }, 0);
  assert.doesNotMatch(handed, /data-bar-act="approve"/);
  assert.match(handed, /answer in the terminal/);
});

test('a card names who asks, its note and passage, its options and the five answers', () => {
  const html = bar.barCardHtml(card, 0, 3, bar.barEmptyDraft(card));
  assert.match(html, /<b>An agent<\/b> asks/);
  assert.match(html, /REQ-0109 › “neither ads nor unlimited puzzles”/);
  assert.match(html, /1 of 3/);
  assert.match(html, /data-bar-option="1"><kbd>1<\/kbd>Yes, reword criterion 7/);
  const answers = [...html.matchAll(/data-bar-answer="(\w+)"[^>]*><kbd>(\w)<\/kbd>(\w+)/g)].map((m) => `${m[2]}:${m[3]}`);
  assert.deepEqual(answers, ['a:Accept', 'c:Change', 'r:Reply', 'd:Decline', 'l:Later']);
  assert.doesNotMatch(html, /changed since asked/);
  assert.match(bar.barCardHtml({ ...card, changed_since_asked: true }, 0, 1, bar.barEmptyDraft(card)), /changed since asked/);
});

test('a picked option goes into the answer, and picking it again unpicks it', () => {
  let d = bar.barPick(card, bar.barEmptyDraft(card), 2);
  assert.equal(d.option, 2);
  assert.match(bar.barCardHtml(card, 0, 1, d), /class="bar-opt sel" data-bar-option="2"/);
  assert.deepEqual(bar.barAnswerBody(card, d, 'accept'), { card_id: 'c1', verb: 'accept', option: 2 });
  assert.equal(bar.barPick(card, d, 2).option, null);
  assert.equal(bar.barPick(card, d, 7).option, 2, 'an option the card does not offer changes nothing');
  d = { ...d, text: '  only for user-made puzzles ' };
  assert.equal(bar.barAnswerBody(card, d, 'reply').text, 'only for user-made puzzles');
});

test('several questions are answered one at a time before Accept or Reply can send', () => {
  const multi = {
    ...card, options: [], parts: [
      { title: 'Unlimited puzzles?', options: ['Yes', 'No'], passage: { heading: 'Proposed amendments' } },
      { title: 'Keep the Master tile line?', options: ['Keep', 'Replace'] },
    ],
  };
  let d = bar.barEmptyDraft(multi);
  let html = bar.barCardHtml(multi, 0, 1, d);
  assert.match(html, /question 1 of 2/);
  assert.match(html, /REQ-0109 › Proposed amendments/, 'a part names its own passage');
  assert.match(html, /data-bar-answer="accept" disabled/);
  assert.doesNotMatch(html, /data-bar-answer="later" disabled/, 'Later never waits for answers');
  d = bar.barPick(multi, d, 2);
  assert.equal(d.part, 1, 'answering one moves to the next');
  html = bar.barCardHtml(multi, 0, 1, d);
  assert.match(html, /question 2 of 2/);
  assert.match(html, /<ol class="bar-given"><li><span class="bar-given-q">Unlimited puzzles\?<\/span> → No<\/li><\/ol>/,
    'the answer to question 1 stays on screen while question 2 is asked');
  d = bar.barPick(multi, d, 1);
  assert.doesNotMatch(bar.barCardHtml(multi, 0, 1, d), /data-bar-answer="accept" disabled/);
  assert.deepEqual(JSON.parse(JSON.stringify(bar.barAnswerBody(multi, d, 'accept').parts)),
    [{ option: 2, text: '' }, { option: 1, text: '' }]);
});

test('text from an agent is drawn as text', () => {
  const evil = { ...card, title: '<img src=x onerror=alert(1)>', options: ['<b>x</b>'], asked_by: '<script>' };
  const html = bar.barCardHtml(evil, 0, 1, bar.barEmptyDraft(evil));
  assert.doesNotMatch(html, /<img|<script|<b>x/);
  assert.match(html, /&lt;img src=x/);
  assert.doesNotMatch(bar.barPromptHtml({ approval_id: '"x', tool: '<i>', prompt: '</pre><b>', status: 'open' }, 0), /<i>|<\/pre><b>/);
});

test('a kind with no file is drawn and answered as a question; a registered kind draws itself (TASK-0761)', () => {
  const triage = { ...card, kind: 'triage' };
  const asQuestion = bar.barCardHtml(triage, 0, 1, bar.barEmptyDraft(triage));
  assert.match(asQuestion, /data-bar-option="1"/, 'no entry: the options are drawn as a question\'s');
  assert.deepEqual(bar.barAnswerBody(triage, { ...bar.barEmptyDraft(triage), option: 1 }, 'accept'),
    { card_id: 'c1', verb: 'accept', option: 1 });

  bar.barRegisterKind('steps-test', {
    body: (c, d) => `<button data-bar-kind="pass">step ${d.extra.step ?? 1}</button>`,
    answers: (c, d, all) => all.filter((a) => a.verb !== 'change'),
    answerBody: (c, d) => ({ payload: { results: ['pass'] } }),
  });
  const own = { ...card, kind: 'steps-test' };
  const html = bar.barCardHtml(own, 0, 1, bar.barEmptyDraft(own));
  assert.match(html, /<div class="bar-kind bar-kind-steps-test"><button data-bar-kind="pass">step 1<\/button><\/div>/);
  assert.doesNotMatch(html, /data-bar-option=/, 'the kind draws in place of the options');
  assert.doesNotMatch(html, /data-bar-answer="change"/);
  assert.deepEqual(JSON.parse(JSON.stringify(bar.barAnswerBody(own, bar.barEmptyDraft(own), 'accept'))),
    { card_id: 'c1', verb: 'accept', payload: { results: ['pass'] } });
  assert.equal(Object.keys(bar.barKind(triage)).length, 0);
});

// ---- a question that lapsed into its assumption (FEAT-0178, TASK-0783) ----

test('the quiet bar says how many cards lapsed and offers to open them', () => {
  const none = bar.barQuietHtml('Cockpit', [], 0, 0);
  assert.ok(!none.includes('lapsed'));
  const some = bar.barQuietHtml('Cockpit', [], 0, 2);
  assert.match(some, /2 lapsed into the agent's assumption/);
  assert.match(some, /data-bar-act="show-lapsed"/);
});

test('a lapsed card names its assumption and offers no Later', () => {
  const lapsed = { ...card, assumption: 'keep it', lapse: { assumption: 'keep it', hours: 24 } };
  const html = bar.barCardHtml(lapsed, 0, 1, bar.barEmptyDraft(lapsed));
  assert.match(html, /No answer came in 24 hours/);
  assert.match(html, /went on with: keep it/);
  assert.doesNotMatch(html, /Unconfirmed/, 'D2 was confirmed on 2026-10-29');
  assert.ok(!html.includes('data-bar-answer="later"'));
  assert.match(html, /data-bar-answer="accept"/);
  const open = bar.barCardHtml({ ...card, assumption: 'keep it' }, 0, 1, bar.barEmptyDraft(card));
  assert.match(open, /If you do not answer: keep it/);
  assert.match(open, /data-bar-answer="later"/);
});

test('the assumption of a lapsed card is escaped', () => {
  const lapsed = { ...card, lapse: { assumption: '<img src=x onerror=1>', hours: 24 } };
  const html = bar.barCardHtml(lapsed, 0, 1, bar.barEmptyDraft(lapsed));
  assert.ok(!html.includes('<img'));
});

// ---- the review's findings, round 1 (TASK-0787) ----

test('a prompt shows Claude\'s line on why and the step its session is on, and nothing it does not have', () => {
  const p = { approval_id: 'ap1', session_id: 's-1', tool: 'Bash', prompt: 'npm test', status: 'open',
    input: { command: 'npm test', description: 'Run the <desktop> suite' } };
  const now = { source: 'prompt', item: { id: 'TASK-0787', title: "The review's findings are fixed" } };
  const step = bar.barPromptStep(p, 's-1', now);
  const html = bar.barPromptHtml(p, 0, step);
  assert.match(html, /Why, in Claude's words: Run the &lt;desktop&gt; suite/);
  assert.match(html, /Working on TASK-0787 The review's findings are fixed/);
  // Another session's trail, an agent's call, or only the focus: no step.
  assert.equal(bar.barPromptStep(p, 's-2', now), null);
  assert.equal(bar.barPromptStep({ ...p, agent_id: 'ag1' }, 's-1', now), null);
  assert.equal(bar.barPromptStep(p, 's-1', { ...now, source: 'focus' }), null);
  const bare = bar.barPromptHtml({ ...p, input: { command: 'ls' } }, 0, null);
  assert.doesNotMatch(bare, /bar-why|bar-step/);
});

test('on a card with several questions only Later and Decline can be sent before each has an answer', () => {
  const multi = { ...card, options: [], parts: [{ title: 'One?', options: ['Y', 'N'] }, { title: 'Two?', options: ['A', 'B'] }] };
  const draft = bar.barEmptyDraft(multi);
  const enabled = ['accept', 'change', 'reply', 'decline', 'later'].filter((v) => bar.barAnswerEnabled(multi, draft, v));
  assert.deepEqual(enabled, ['decline', 'later']);
  const done = bar.barPick(multi, bar.barPick(multi, draft, 1), 2);
  assert.equal(bar.barAnswerEnabled(multi, done, 'accept'), true);
  assert.equal(bar.barAnswerEnabled(card, bar.barEmptyDraft(card), 'accept'), true);
  // The drawing follows the same rule.
  const html = bar.barCardHtml(multi, 0, 1, draft);
  assert.match(html, /data-bar-answer="accept" disabled/);
  assert.doesNotMatch(html, /data-bar-answer="later" disabled/);
  // A lapsed card offers no Later, to the keys as to the eye.
  assert.ok(!bar.barOffered({ ...card, lapse: { assumption: 'x' } }, bar.barEmptyDraft(card)).some((a) => a.verb === 'later'));
});

test('the bar waits until the next Later card is due, plus a second, and no timer without one', () => {
  const now = Date.parse('2026-10-29T10:00:00Z');
  assert.equal(bar.barDueDelay('2026-10-29T11:00:00Z', now), 3600 * 1000 + 1000);
  assert.equal(bar.barDueDelay('2026-10-29T09:00:00Z', now), 1000, 'a time already past looks again at once');
  assert.equal(bar.barDueDelay(null, now), null);
  assert.equal(bar.barDueDelay('not a time', now), null);
});

test('a quote is found across runs of spaces and newlines, and the raw characters are marked', () => {
  const texts = ['Intro.   \n\n  The   description\n mentions ', 'neither ads', '  nor\n  unlimited puzzles.  End'];
  const spans = bar.barQuoteSpans(texts, 'description mentions neither ads nor unlimited puzzles');
  const marked = spans.map((s) => texts[s.node].slice(s.from, s.to));
  assert.deepEqual(marked, ['description\n mentions ', 'neither ads', '  nor\n  unlimited puzzles']);
  assert.deepEqual(bar.barQuoteSpans(['a   b'], 'nothing here'), []);
  assert.deepEqual(bar.barQuoteSpans(['x'], '   '), []);
});

// ---- the review's findings (TASK-0788) ----

test('a lapsed card has a Back button, and an open card does not', () => {
  const lapsed = { ...card, lapse: { assumption: 'keep it', hours: 24 } };
  assert.match(bar.barCardHtml(lapsed, 0, 1, bar.barEmptyDraft(lapsed)), /data-bar-act="leave-lapsed"><kbd>Esc<\/kbd>Back/);
  assert.doesNotMatch(bar.barCardHtml(card, 0, 1, bar.barEmptyDraft(card)), /leave-lapsed/);
});

test('a card on screen says that lapsed cards exist', () => {
  const html = bar.barCardHtml(card, 0, 1, bar.barEmptyDraft(card), undefined, false, 3);
  assert.match(html, /3 more lapsed into the agent's assumption/);
  assert.doesNotMatch(bar.barCardHtml(card, 0, 1, bar.barEmptyDraft(card)), /lapsed into/);
  const lapsed = { ...card, lapse: { assumption: 'keep it', hours: 24 } };
  assert.doesNotMatch(bar.barCardHtml(lapsed, 0, 1, bar.barEmptyDraft(lapsed), undefined, false, 3), /more lapsed/,
    'inside the lapsed view the count is the "n of m" already shown');
});

test('the lapsed view shows lapsed cards only while nothing else is open', () => {
  const lapsed = [{ ...card, card_id: 'l1', lapse: { assumption: 'x' } }];
  const open = [{ ...card, card_id: 'o1' }];
  const view = (a, b, c) => JSON.parse(JSON.stringify(bar.barLapsedView(a, b, c)));
  assert.deepEqual(view(true, lapsed, []).cards.map((c) => c.card_id), ['l1']);
  assert.equal(view(true, lapsed, []).show, true);
  const meanwhile = view(true, lapsed, open);
  assert.equal(meanwhile.show, false, 'a new open question left the lapsed view');
  assert.deepEqual(meanwhile.cards.map((c) => c.card_id), ['o1']);
  assert.equal(view(true, [], []).show, false, 'nothing lapsed, so there is no view to be in');
  assert.equal(view(false, lapsed, []).cards.length, 0, 'not asked for, so not shown');
});

test('the status line after an answer says whether it was written into the note (TASK-0816)', () => {
  assert.equal(bar.barAnsweredStatus('REQ-0109', 'accept', { status: 'answered', answer: { into_note: true } }),
    'Answered; written into REQ-0109');
  // A card from before TASK-0816 carries no into_note: it was written.
  assert.equal(bar.barAnsweredStatus('REQ-0109', 'decline', { status: 'answered', answer: {} }),
    'Answered; written into REQ-0109');
  assert.equal(bar.barAnsweredStatus('FEAT-0168', 'decline', { status: 'answered', answer: { into_note: false } }),
    'Declined; nothing written into FEAT-0168, which was only a guess');
  assert.match(bar.barAnsweredStatus('REQ-0109', 'accept', { status: 'open' }), /^Sent; the card stays/);
  assert.match(bar.barAnsweredStatus('REQ-0109', 'later', undefined), /^Put away/);
});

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
//   its answers with their keys: a question card offers Accept, Decline and
//   Later, as its note box takes the place of Change and Reply;
// - several questions are answered one at a time, picking an option leaves
//   the question on screen for a note, and Accept stays disabled until each
//   question has an option or a note;
// - a note goes into the answer's body with its question's option, and an
//   option that asks for a note turns the box amber until one is written;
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
  bar = new Function(`${src}\nreturn { barSplitOption, barSetNote, barGoPart, barNotesOwed, barIsQuestion, barQuietHtml, barPromptHtml, barCardHtml, barAnswerBody, barPick, barStarts, barEmptyDraft, barWhere, barRegisterKind, barKind, barLapsedView,
    barPromptStep, barAnswerEnabled, barOffered, barDueDelay, barQuoteSpans, barAnsweredStatus, barTickedNames, barCurrentAnswer };`)();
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
  assert.match(html, /title="Nothing waits on you in your-puzzle"><span class="bar-qdot"><\/span><b>Nothing waits on you<\/b>/);
  assert.match(html, /data-bar-start="Walk"><b>2<\/b> to walk</);
  assert.match(html, /data-bar-start="Triage"><b>1<\/b> to triage</);
  assert.doesNotMatch(html, /Accept/, 'an item the badge does not count is not offered');
  assert.match(html, /2 prompts in other projects/);
  assert.doesNotMatch(bar.barQuietHtml('p', [], 0), /other projects/);
  // Prompts elsewhere are named by project, each a button to it; the line
  // says what the session is on (the redesign, 2026-11-20).
  const named = bar.barQuietHtml('your-puzzle', [], [{ id: 'ws2', name: 'Your Trainer', count: 1 }, { id: 'ws3', name: 'Bench', count: 0 }], 0, 0,
    { source: 'prompt', item: { id: 'TASK-0037', title: 'Bring the right horn out' } });
  assert.match(named, /data-bar-act="open-ws" data-bar-ws="ws2"><b>1<\/b> prompt in Your Trainer</);
  assert.doesNotMatch(named, /Bench/, 'a project with no prompt is not named');
  assert.match(named, /The session is on <b>TASK-0037<\/b><\/span><span class="bar-now-title">Bring the right horn out/);
  assert.match(bar.barQuietHtml('p', [], 0, 0, 0, { source: 'focus', item: { id: 'FEAT-0184', title: 'x' } }), /Focus: <b>FEAT-0184<\/b>/);
  assert.doesNotMatch(bar.barQuietHtml('p', [], 0, 0, 0, null), /bar-now/);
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

test('a question card names who asks, its note and passage, its options, a note box and three answers', () => {
  const html = bar.barCardHtml(card, 0, 3, bar.barEmptyDraft(card));
  assert.match(html, /<b>An agent<\/b> asks/);
  assert.match(html, /REQ-0109 › “neither ads nor unlimited puzzles”/);
  assert.match(html, /1 of 3/);
  assert.match(html, /data-bar-option="1"><kbd>1<\/kbd><span class="bar-qlab">Yes, reword criterion 7<\/span>/);
  const answers = [...html.matchAll(/data-bar-answer="(\w+)"[^>]*><kbd>(\w)<\/kbd>(\w+)/g)].map((m) => `${m[2]}:${m[3]}`);
  assert.deepEqual(answers, ['d:Decline', 'l:Later', 'a:Accept'], 'the note box takes the place of Change and Reply; Accept comes last');
  assert.match(html, /class="bar-ans bar-ans-accept bar-primary"/);
  assert.match(html, /<textarea id="bar-note" class="bar-note-text" data-bar-note/);
  assert.doesNotMatch(html, /changed since asked/);
  assert.match(bar.barCardHtml({ ...card, changed_since_asked: true }, 0, 1, bar.barEmptyDraft(card)), /changed since asked/);
});

test('a picked option goes into the answer, and picking it again unpicks it', () => {
  let d = bar.barPick(card, bar.barEmptyDraft(card), 2);
  assert.equal(d.option, 2);
  assert.match(bar.barCardHtml(card, 0, 1, d), /class="bar-qopt sel" role="radio" aria-checked="true" data-bar-option="2"/);
  assert.deepEqual(bar.barAnswerBody(card, d, 'accept'), { card_id: 'c1', verb: 'accept', option: 2 });
  assert.equal(bar.barPick(card, d, 2).option, null);
  assert.equal(bar.barPick(card, d, 7).option, 2, 'an option the card does not offer changes nothing');
  d = bar.barSetNote(card, d, '  only for user-made puzzles ');
  assert.deepEqual(bar.barAnswerBody(card, d, 'accept'), { card_id: 'c1', verb: 'accept', option: 2, text: 'only for user-made puzzles' },
    'the note goes with the chosen option');
  assert.match(bar.barCardHtml(card, 0, 1, d), /data-bar-note[^>]*>  only for user-made puzzles <\/textarea>/);
});

test('several questions are answered one at a time, each with an option or a note, before Accept can send', () => {
  const multi = {
    ...card, options: [], parts: [
      { title: 'Unlimited puzzles?', options: ['Yes', 'No'], passage: { heading: 'Proposed amendments' } },
      { title: 'Keep the Master tile line?', options: ['Keep', 'Replace'] },
    ],
  };
  let d = bar.barEmptyDraft(multi);
  let html = bar.barCardHtml(multi, 0, 1, d);
  assert.match(html, /asks you 2 questions/);
  assert.match(html, /class="bar-qrow cur" data-bar-act="part" data-bar-part="0"/);
  assert.match(html, /REQ-0109 › Proposed amendments/, 'a part names its own passage');
  assert.match(html, /data-bar-answer="accept" disabled><kbd>a<\/kbd>Accept · 0 of 2 answered/);
  assert.match(html, /data-bar-answer="accept" disabled/);
  assert.doesNotMatch(html, /data-bar-answer="later" disabled/, 'Later never waits for answers');
  d = bar.barPick(multi, d, 2);
  assert.equal(d.part, 0, 'picking an option leaves the question on screen, so a note can be added');
  assert.match(bar.barCardHtml(multi, 0, 1, d), /data-bar-act="part-prev" disabled/);
  assert.match(bar.barCardHtml(multi, 0, 1, d), /data-bar-act="part-next">/);
  d = bar.barGoPart(multi, d, 1);
  assert.equal(bar.barGoPart(multi, d, 5).part, 1, 'Next stops at the last question');
  html = bar.barCardHtml(multi, 0, 1, d);
  assert.match(html, /class="bar-qrow cur" data-bar-act="part" data-bar-part="1"/);
  assert.match(html, /class="bar-qrow done" data-bar-act="part" data-bar-part="0"[^>]*><span class="bar-qn">✓<\/span><span class="bar-qname">Unlimited puzzles\?<\/span><span class="bar-qsaid">No<\/span>/,
    'the answer to question 1 stays on screen while question 2 is asked');
  assert.match(html, /Accept · 1 of 2 answered/);
  d = bar.barSetNote(multi, d, 'with a link to the rules');
  assert.doesNotMatch(bar.barCardHtml(multi, 0, 1, d), /data-bar-answer="accept" disabled/, 'a note alone answers a question');
  assert.match(bar.barCardHtml(multi, 0, 1, d), /Accept · send 2 answers/);
  d = bar.barPick(multi, d, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(bar.barAnswerBody(multi, d, 'accept').parts)),
    [{ option: 2, text: '' }, { option: 1, text: 'with a link to the rules' }], 'a pick keeps the note already written');
  d = bar.barSetNote(multi, bar.barPick(multi, d, 1), '');
  assert.equal(d.parts[1], null, 'with its option taken back and its note emptied, the question is unanswered again');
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
  assert.match(some, /title="2 cards lapsed into the agent's assumption; open to overturn"><b>2<\/b> lapsed<\/button>/);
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
  const done = bar.barPick(multi, bar.barGoPart(multi, bar.barPick(multi, draft, 1), 1), 2);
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

test('an option that asks for the note field turns the note box amber until a note is written', () => {
  // Claude Code's question dialog has a notes field, and its options say so
  // (Man on spacehopper, card 8a1c5f5ecccd); the bar is where that note goes.
  const asks = {
    ...card, options: [], parts: [
      { title: 'Are the horns right now?', options: ['Yes, keep them: The horns stay.', 'Not yet: The horns are still wrong. Say in the note field what you see.'] },
      { title: 'Commit?', options: ['Commit', 'Wait'] },
    ],
  };
  let d = bar.barPick(asks, bar.barEmptyDraft(asks), 2);
  assert.deepEqual(bar.barNotesOwed(asks, d), [1]);
  let html = bar.barCardHtml(asks, 0, 1, d);
  assert.match(html, /<div class="bar-notebox owes"><label for="bar-note">“Not yet” asks you to say more/);
  assert.match(html, /Question 1 asks for a note that is still empty/);
  d = bar.barSetNote(asks, d, 'the right horn comes out at the forearm');
  assert.deepEqual(bar.barNotesOwed(asks, d), []);
  html = bar.barCardHtml(asks, 0, 1, d);
  assert.match(html, /<div class="bar-notebox"><label for="bar-note">Note on question 1 \(optional\)/);
  assert.doesNotMatch(html, /asks for a note that is still empty/);
  assert.match(html, /<span class="bar-qlab">Not yet<\/span><span class="bar-qwants">asks for a note<\/span><span class="bar-qdesc">The horns are still wrong\./,
    'the label and the description are drawn apart, with the note it asks for');
  // In the list of questions, question 1 says its choice has its note.
  html = bar.barCardHtml(asks, 0, 1, bar.barGoPart(asks, d, 1));
  assert.match(html, /<span class="bar-qsaid">Not yet \+ note<\/span>/);
  assert.match(bar.barCardHtml(asks, 0, 1, bar.barPick(asks, bar.barEmptyDraft(asks), 2)), /class="bar-qrow cur owes"[^]*?<span class="bar-qsaid">note owed · Not yet<\/span>/);
  // A card with one question owes its note the same way.
  const one = { ...card, options: ['Fine', 'Other: say in the note field'] };
  assert.deepEqual(bar.barNotesOwed(one, bar.barPick(one, bar.barEmptyDraft(one), 2)), [1]);
  assert.deepEqual(bar.barNotesOwed(one, bar.barPick(one, bar.barEmptyDraft(one), 1)), []);
});

test('only a question card has a note box; a kind with its own file keeps Change and Reply', () => {
  bar.barRegisterKind('own-kind-test', {});
  const own = { ...card, kind: 'own-kind-test' };
  assert.equal(bar.barIsQuestion(own), false);
  const html = bar.barCardHtml(own, 0, 1, bar.barEmptyDraft(own));
  assert.doesNotMatch(html, /data-bar-note/);
  assert.match(html, /data-bar-answer="change"/);
  assert.match(html, /data-bar-answer="reply"/);
});

test('a question card shows the dialog\'s short names, the note\'s title and its pictures', () => {
  const dialog = {
    ...card, options: [], note_id: 'TASK-0037', note_title: 'Bring the right horn out of the top of its fist',
    pictures: [{ url: '/docs/tasks/__attachments__/a.jpg', name: 'a.jpg' }],
    parts: [{ title: 'Are the horns right now?', header: 'Horns', options: ['Yes, keep them (Recommended): The horns stay.'] },
      { title: 'Commit?', header: 'Commit', options: ['Commit', 'Wait'] }],
  };
  const html = bar.barCardHtml(dialog, 0, 2, bar.barEmptyDraft(dialog), undefined, false, 0, 'http://127.0.0.1:8777');
  assert.match(html, /<b>TASK-0037<\/b><span>Bring the right horn out of the top of its fist<\/span>/);
  assert.match(html, /<span class="bar-qname">Horns<\/span>/);
  assert.match(html, /<span class="bar-qname">Commit<\/span>/);
  assert.match(html, /<img src="http:\/\/127\.0\.0\.1:8777\/docs\/tasks\/__attachments__\/a\.jpg"/);
  assert.match(html, /<span class="bar-qlab">Yes, keep them<span class="bar-qmark">recommended<\/span><\/span><span class="bar-qdesc">The horns stay\.<\/span>/);
  assert.match(html, /card 1 of 2/);
  assert.match(html, /data-bar-act="receive" aria-expanded="false"><kbd>w<\/kbd>What the agent receives/);
  assert.doesNotMatch(html, /bar-receive-text/);
  const open = bar.barCardHtml(dialog, 0, 2, bar.barEmptyDraft(dialog), undefined, false, 0, '', '1. Horns? → <b>');
  assert.match(open, /<pre id="bar-receive-text" class="bar-receive-text">1\. Horns\? → &lt;b&gt;<\/pre>/, 'the preview is drawn as text');
  // A question with no short name is listed by its first words.
  const plain = { ...dialog, parts: [{ title: 'In the preview of TASK-0037 the right horn now comes out', options: ['Yes'] }, { title: 'Commit?', options: [] }] };
  assert.match(bar.barCardHtml(plain, 0, 1, bar.barEmptyDraft(plain)), /<span class="bar-qname">In the preview of TASK-0037 the…<\/span>/);
  // A long sentence with a colon far in is one label, not split.
  const long = 'Commit and push all of it now so that GitHub has a copy, including the pictures: they are small';
  assert.deepEqual(JSON.parse(JSON.stringify(bar.barSplitOption(long))), { label: long, desc: '', mark: '' });
  // "(Recommended)" ends the label even when the label has a colon, and a
  // description that quotes it keeps the words (review of FEAT-0184).
  const split = (o) => JSON.parse(JSON.stringify(bar.barSplitOption(o)));
  assert.deepEqual(split('Option B: strict (Recommended): Turns on the strict parser'),
    { label: 'Option B: strict', desc: 'Turns on the strict parser', mark: 'recommended' });
  assert.deepEqual(split('Keep: the dialog marks one "(Recommended)" option and this quotes it'),
    { label: 'Keep', desc: 'the dialog marks one "(Recommended)" option and this quotes it', mark: '' });
  assert.deepEqual(split('Build it all (proposed)'), { label: 'Build it all', desc: '', mark: 'proposed' });
  // A Decline before every question is answered carries the notes typed so far.
  const two = { ...dialog, card_id: 'c2' };
  const noted = bar.barSetNote(two, bar.barEmptyDraft(two), 'the premise is wrong');
  assert.deepEqual(JSON.parse(JSON.stringify(bar.barAnswerBody(two, noted, 'decline'))),
    { card_id: 'c2', verb: 'decline', text: 'Question 1: the premise is wrong' }, 'Decline dropped the note');
});

test('the quiet bar never grows into the terminal\'s height', async () => {
  // The bar element carries `bar-quiet` and sits in the column above the
  // terminal; a grow rule on that class took half the column (2026-11-20,
  // Edwin: "takes up way too much space"). Only the line inside may grow.
  const css = await fs.readFile(new URL('../src/renderer/renderer.css', import.meta.url), 'utf8');
  assert.match(css, /\.answer-bar\.bar-quiet \{ flex: 0 0 auto; \}/);
  assert.doesNotMatch(css, /^\.bar-quiet \{[^}]*flex: 1/m, 'the bar element itself grows again');
});

// ---- a question that takes several options (FEAT-0190, TASK-0857) ----------

const plain = (v) => JSON.parse(JSON.stringify(v));
const formats = { card_id: 'm1', kind: 'question', note_id: 'REQ-0109', note_rel: 'r.md', title: 'Which formats?',
  options: ['CSV: comma separated', 'JSON', 'Other: say in the note field'], several: true, asked_by: 'agent' };
const mixed = { card_id: 'm2', kind: 'question', note_id: 'REQ-0109', note_rel: 'r.md', title: '2 questions', asked_by: 'agent',
  parts: [{ title: 'How big?', options: ['Small', 'Large'] }, { title: 'Which formats?', options: formats.options, several: true }] };
const draw = (c, draft) => bar.barCardHtml(c, 0, 1, draft);
const picks = (c, ...ns) => ns.reduce((d, n) => bar.barPick(c, d, n), bar.barEmptyDraft(c));
const tag = (html, n) => html.match(new RegExp(`<button[^>]*data-bar-option="${n}"[^>]*>.*?</button>`))[0];

test('a question that takes several options is drawn with tick boxes; one that takes one is not', () => {
  const html = draw(formats, picks(formats, 2));
  assert.match(html, /role="group" aria-label="Options, any number"/);
  assert.match(tag(html, 1), /role="checkbox" aria-checked="false".*<span class="bar-qbox" aria-hidden="true"><\/span>/);
  assert.match(tag(html, 2), /role="checkbox" aria-checked="true".*<span class="bar-qbox" aria-hidden="true">✓<\/span>/);
  assert.match(html, /<kbd>1<\/kbd>–<kbd>3<\/kbd> tick, any number/);
  const one = draw(card, bar.barEmptyDraft(card));
  assert.match(one, /role="radiogroup"/);
  assert.match(one, /role="radio"/);
  assert.doesNotMatch(one, /checkbox|bar-qbox|tick, any number/);
});

test('each pick ticks or unticks one option, in rising order, and a number past the end does nothing', () => {
  assert.deepEqual(plain(picks(formats, 3, 1).options), [1, 3]);
  assert.deepEqual(plain(picks(formats, 3, 1, 3).options), [1]);
  assert.equal(picks(formats, 1, 1).options, undefined);
  assert.equal(picks(formats, 4).options, undefined);
  assert.equal(picks(formats, 1).option, null);
});

test('the answer carries options for a several question and option for the others, on one card', () => {
  assert.deepEqual(plain(bar.barAnswerBody(formats, picks(formats, 2, 1), 'accept')),
    { card_id: 'm1', verb: 'accept', options: [1, 2] });
  let draft = picks(mixed, 2);
  draft = bar.barGoPart(mixed, draft, 1);
  draft = bar.barPick(mixed, bar.barPick(mixed, draft, 3), 1);
  draft = bar.barSetNote(mixed, draft, 'xlsx too');
  assert.deepEqual(plain(bar.barAnswerBody(mixed, draft, 'accept')).parts,
    [{ option: 2, text: '' }, { option: null, options: [1, 3], text: 'xlsx too' }]);
  // The ticks and the note stay while the other question is on screen.
  const back = bar.barGoPart(mixed, bar.barGoPart(mixed, draft, 0), 1);
  assert.deepEqual(plain(bar.barCurrentAnswer(mixed, back)), { option: null, options: [1, 3], text: 'xlsx too' });
  const html = draw(mixed, draft);
  assert.match(html, /<span class="bar-qsaid">CSV, Other \+ note<\/span>/);
  // Decline sends the notes and no ticks.
  assert.deepEqual(plain(bar.barAnswerBody(mixed, draft, 'decline')).parts,
    [{ option: 2, text: '' }, { option: null, text: 'xlsx too' }]);
  assert.deepEqual(plain(bar.barAnswerBody(mixed, bar.barPick(mixed, bar.barGoPart(mixed, picks(mixed, 1), 1), 1), 'decline')),
    { card_id: 'm2', verb: 'decline' }, 'a Decline sent a tick');
  assert.deepEqual(plain(bar.barAnswerBody(formats, picks(formats, 1), 'decline')), { card_id: 'm1', verb: 'decline' });
  assert.deepEqual(plain(bar.barAnswerBody(formats, picks(formats, 1), 'later')), { card_id: 'm1', verb: 'later' });
});

test('Accept waits for a tick or a note on a several question, also on a one-question card', () => {
  const none = bar.barEmptyDraft(formats);
  assert.equal(bar.barAnswerEnabled(formats, none, 'accept'), false);
  assert.match(draw(formats, none), /data-bar-answer="accept" disabled/);
  assert.equal(bar.barAnswerEnabled(formats, none, 'decline'), true);
  assert.equal(bar.barAnswerEnabled(formats, none, 'later'), true);
  assert.equal(bar.barAnswerEnabled(formats, picks(formats, 1), 'accept'), true);
  assert.equal(bar.barAnswerEnabled(formats, bar.barSetNote(formats, none, 'none of these'), 'accept'), true);
  assert.equal(bar.barAnswerEnabled(card, bar.barEmptyDraft(card), 'accept'), true, 'a one-option card changed');
  // On several questions, an unticked several question is not answered.
  assert.equal(bar.barAnswerEnabled(mixed, picks(mixed, 1), 'accept'), false);
  const both = bar.barPick(mixed, bar.barGoPart(mixed, picks(mixed, 1), 1), 2);
  assert.equal(bar.barAnswerEnabled(mixed, both, 'accept'), true);
  assert.equal(bar.barAnswerEnabled(mixed, bar.barPick(mixed, both, 2), 'accept'), false);
});

test('a ticked option that asks for a note turns the box amber until it is unticked', () => {
  const owing = picks(formats, 1, 3);
  const html = draw(formats, owing);
  assert.match(html, /bar-notebox owes/);
  assert.match(html, /“Other” asks you to say more/);
  assert.match(html, /A ticked option asks for a note that is still empty/);
  assert.doesNotMatch(draw(formats, bar.barPick(formats, owing, 3)), /owes|bar-owed/);
});

test('the names of every ticked option are those the sentence after sending uses', () => {
  assert.deepEqual(plain(bar.barTickedNames(formats, picks(formats, 2, 1))), ['CSV', 'JSON']);
  assert.deepEqual(plain(bar.barTickedNames(mixed, bar.barPick(mixed, bar.barGoPart(mixed, picks(mixed, 1), 1), 2))), ['JSON']);
});

// ---- the bar names ticked options as the record does (TASK-0861) -----------

const LONG = 'Keep the old export and add the new one beside it until the release after this one';
const labelled = (options, labels) => ({ ...card, card_id: 'n1', options, ...(labels ? { labels } : {}), several: true });
const ticked = (c, ...options) => ({ ...bar.barEmptyDraft(c), options });
const sentNames = (c, d) => JSON.parse(JSON.stringify(bar.barTickedNames(c, d)));
const rows = (html) => [...html.matchAll(/<span class="bar-qlab">(.*?)<\/button>/g)].map((m) => m[1].replace(/<[^>]*>/g, '|'));

test('a dialog label with a colon or over 60 characters is named whole, on the row and after sending', () => {
  const c = labelled(['Python: 3.11: the older one', 'Python: 3.12', `${LONG}: two files`],
    ['Python: 3.11', 'Python: 3.12', LONG]);
  assert.deepEqual(sentNames(c, ticked(c, 1, 2, 3)), ['Python: 3.11', 'Python: 3.12', LONG]);
  const shown = rows(bar.barCardHtml(c, 0, 1, ticked(c, 1)));
  assert.match(shown[0], /^Python: 3\.11\|.*the older one/);
  assert.match(shown[2], new RegExp(`^${LONG}\\|.*two files`));
});

test('without labels, two options that would get the same name are named by their full text', () => {
  const c = labelled(['Phase 1: bar', 'Phase 1: store', 'Neither']);
  assert.deepEqual(sentNames(c, ticked(c, 1, 2)), ['Phase 1: bar', 'Phase 1: store']);
  assert.match(rows(bar.barCardHtml(c, 0, 1, ticked(c)))[1], /^Phase 1: store/);
});

test('the list of questions and the owed note use the same names, on a card with several questions', () => {
  const parts = [
    { title: 'Which versions?', several: true, options: ['Python: 3.11: say in the note field', 'Python: 3.12'],
      labels: ['Python: 3.11', 'Python: 3.12'] },
    { title: 'B?', options: ['c', 'd'] },
  ];
  const c = { ...card, card_id: 'n2', options: [], parts };
  let d = bar.barPick(c, bar.barPick(c, bar.barEmptyDraft(c), 1), 2);
  const html = bar.barCardHtml(c, 0, 1, d);
  assert.match(html, /“Python: 3\.11” asks you to say more/);
  assert.match(html, /note owed · Python: 3\.11, Python: 3\.12/);
  assert.deepEqual(sentNames(c, d), ['Python: 3.11', 'Python: 3.12']);
});

test('a comma is quoted, a long label with no description is cut in a list and not on its row', () => {
  const long = 'x'.repeat(130);
  const c = labelled(['Yes, please: and more', long, 'Keep (Recommended): as it is'],
    ['Yes, please', long, 'Keep (Recommended)']);
  assert.deepEqual(sentNames(c, ticked(c, 1, 2, 3)), ['"Yes, please"', `${'x'.repeat(119)}…`, 'Keep (Recommended)']);
  const shown = rows(bar.barCardHtml(c, 0, 1, ticked(c)));
  assert.ok(shown[1].startsWith(long));
  assert.match(shown[2], /^Keep\|recommended\|.*as it is/);
});

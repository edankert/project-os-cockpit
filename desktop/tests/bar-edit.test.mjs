// The `edit` card in the bar (FEAT-0174, TASK-0769 and TASK-0770).
//
// Runs the built answer-bar.js and bar-edit.js the way the renderer loads
// them. Each test fails when one promise breaks:
//
// - the kind registers itself, so an edit card is not drawn as a question;
// - a proposed edit shows the old text struck and the new text marked, and
//   offers Accept, Change, Decline and Later;
// - an edit whose old text is gone says so, draws nothing and offers no Accept;
// - an accepted edit says it waits for the agent and offers only Later;
// - Markdown in the old text is reduced to the text the note shows, so the
//   passage can be found in the drawn note;
// - text from an agent is escaped.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let bar;
before(async () => {
  const src = await fs.readFile(path.join(dist, 'answer-bar.js'), 'utf-8');
  const kind = await fs.readFile(path.join(dist, 'bar-edit.js'), 'utf-8');   // fail loudly rather than skip
  bar = new Function(`${src}\n${kind}\nreturn { barCardHtml, barEmptyDraft, barKind, barEditPlain, barEditAnswers, BAR_ANSWERS_DEFAULT };`)();
});

const card = (payload) => ({
  card_id: 'e1', kind: 'edit', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md',
  title: 'Reword criterion 7', asked_by: 'agent',
  payload: { old: 'neither ads nor unlimited puzzles', new: 'neither ads nor unlimited custom puzzles', state: 'proposed', ...payload },
});

const verbs = (c) => [...bar.barCardHtml(c, 0, 1, bar.barEmptyDraft(c)).matchAll(/data-bar-answer="(\w+)"/g)].map((m) => m[1]);

test('an edit card is its own kind, not a question', () => {
  const k = bar.barKind(card({}));
  assert.equal(typeof k.body, 'function');
  assert.equal(typeof k.noteShown, 'function', 'it draws into the note');
  const html = bar.barCardHtml(card({}), 0, 1, bar.barEmptyDraft(card({})));
  assert.match(html, /proposes an edit/);
  assert.match(html, /class="bar-kind bar-kind-edit"/);
});

test('a proposed edit shows the old text struck and the new text marked', () => {
  const html = bar.barCardHtml(card({}), 0, 1, bar.barEmptyDraft(card({})));
  assert.match(html, /<del>neither ads nor unlimited puzzles<\/del> → <ins>neither ads nor unlimited custom puzzles<\/ins>/);
  assert.match(html, /Drawn in the note above as a tracked change\./);
  assert.deepEqual(verbs(card({})), ['accept', 'change', 'decline', 'later']);
});

test('the bar shows the change as the note shows it, not as Markdown', () => {
  const md = card({ old: 'mentions **neither ads** nor', new: 'mentions `ads` nor' });
  const html = bar.barCardHtml(md, 0, 1, bar.barEmptyDraft(md));
  assert.match(html, /<del>mentions neither ads nor<\/del> → <ins>mentions ads nor<\/ins>/);
});

test('a deletion says delete', () => {
  const html = bar.barCardHtml(card({ new: '' }), 0, 1, bar.barEmptyDraft(card({})));
  assert.match(html, /delete <del>neither ads nor unlimited puzzles<\/del>/);
  assert.doesNotMatch(html, /<ins>/);
});

test('an edit whose old text is gone says so and offers no Accept', () => {
  const gone = card({ state: 'gone' });
  const html = bar.barCardHtml(gone, 0, 1, bar.barEmptyDraft(gone));
  assert.match(html, /The old text is no longer in the note: it moved or was edited/);
  assert.match(html, /Nothing is drawn\./);
  assert.doesNotMatch(html, /<del>/);
  assert.deepEqual(verbs(gone), ['change', 'decline', 'later']);
});

test('an accepted edit waits for the agent and offers only Later', () => {
  const waiting = card({ state: 'waiting' });
  const html = bar.barCardHtml(waiting, 0, 1, bar.barEmptyDraft(waiting));
  assert.match(html, /Accepted, waiting for the edit\./);
  assert.match(html, /this closes when REQ-0109 contains the new text/);
  assert.deepEqual(verbs(waiting), ['later']);
  const answers = bar.barEditAnswers(waiting, bar.BAR_ANSWERS_DEFAULT);
  assert.deepEqual(answers.map((a) => a.key), ['l'], 'the keys follow the answers offered');
});

test('Markdown is reduced to the text the note shows', () => {
  assert.equal(bar.barEditPlain('7. The **description** mentions `ads`'), 'The description mentions ads');
  assert.equal(bar.barEditPlain('- [ ] See [[REQ-0026-Only|REQ-0026]] and [the ADR](../x.md)'), 'See REQ-0026 and the ADR');
  assert.equal(bar.barEditPlain('> a *quoted*\n> line'), 'a quoted line');
  assert.equal(bar.barEditPlain('snake_case_name stays'), 'snake_case_name stays');
});

/** A note with just enough DOM for `barEditDraw`: `barMarkQuote` (the
 *  renderer's, stubbed here) wraps the quote in passage marks. */
async function drawIn(found, payload) {
  const src = await fs.readFile(path.join(dist, 'answer-bar.js'), 'utf-8');
  const kind = await fs.readFile(path.join(dist, 'bar-edit.js'), 'utf-8');
  const said = { textContent: 'Drawn in the note above as a tracked change.' };
  const mark = () => {
    const m = { classList: new Set(), dataset: {}, childNodes: [], replaced: false, scrolled: false,
      replaceWith() { m.replaced = true; }, scrollIntoView() { m.scrolled = true; } };
    m.classList.add = m.classList.add.bind(m.classList);
    return m;
  };
  const doc = { marks: [mark()], asked: [],   // a mark left by the bar's passage marking
    querySelectorAll() { return this.marks.filter((m) => !m.replaced); } };
  const stub = (d, quote) => {
    d.asked.push(quote);
    if (!found) return null;
    d.marks.push(mark(), mark());
    return d.marks[1];
  };
  const fakeDocument = { querySelector: (sel) => (sel.includes('data-bar-edit-drawn') ? said : null) };
  const run = new Function('barMarkQuote', 'document', `${src}\n${kind}\nreturn barEditDraw;`)(stub, fakeDocument);
  run(doc, card(payload));
  return { doc, said };
}

test('the note above draws the old text struck and the new text after it', async () => {
  const { doc, said } = await drawIn(true, {});
  assert.equal(doc.marks[0].replaced, true, 'the passage mark already there is cleared first');
  assert.deepEqual(doc.asked, ['neither ads nor unlimited puzzles'], 'the old text is what is marked');
  const [, a, b] = doc.marks;
  assert.ok(a.classList.has('bar-edit-old') && b.classList.has('bar-edit-old'), 'every mark of the old text is struck');
  assert.equal(a.dataset.barEditNew, undefined);
  assert.equal(b.dataset.barEditNew, 'neither ads nor unlimited custom puzzles', 'the new text follows the last mark');
  assert.equal(a.scrolled, true);
  assert.match(said.textContent, /Drawn in the note/);
});

test('an edit whose old text is gone draws nothing in the note', async () => {
  const { doc } = await drawIn(true, { state: 'gone' });
  assert.deepEqual(doc.asked, [], 'it does not even look');
  assert.equal(doc.marks.length, 1);
});

test('an old text the drawn note does not show is said in the bar', async () => {
  const { doc, said } = await drawIn(false, {});
  assert.equal(doc.asked.length, 1);
  assert.match(said.textContent, /could not be found in the note as drawn/);
});

test('text from an agent is escaped', () => {
  const html = bar.barCardHtml(card({ old: '<img src=x onerror=alert(1)>', new: '<b>x</b>' }), 0, 1, bar.barEmptyDraft(card({})));
  assert.doesNotMatch(html, /<img|<b>x/);
  assert.match(html, /&lt;img src=x/);
});

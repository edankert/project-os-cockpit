// The `edit` card in the bar (FEAT-0174, TASK-0769 and TASK-0770). A plain
// script, loaded after answer-bar.js: no imports, no exports.
//
// An agent proposes an edit to a note. While the card shows, the note above
// draws it as a tracked change: the old text struck, the new text marked
// after it. Nothing is written; the agent applies an accepted edit (DES-0018
// D5). The drawing reuses the bar's passage marks, so it goes away with them
// when another card is shown.
//
// The card's payload says where the edit stands: `proposed`; `gone` when the
// old text is no longer in the note, which the card says and draws nothing
// for; `waiting` once accepted, until the note holds the new text.

interface BarEditPayload { old?: string; new?: string; state?: string }

function barEditPayload(card: BarCard): BarEditPayload {
  return (card.payload ?? {}) as BarEditPayload;
}

/** The text a passage of Markdown shows once drawn, for finding it in the
 *  note: list and quote markers, emphasis, code ticks and link targets go. */
function barEditPlain(md: string): string {
  return String(md ?? '')
    .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+(\[[ xX~]\]\s+)?|\d+[.)]\s+)/gm, '')
    .replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/!?\[\[([^\]]+)\]\]/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|`)/g, '')
    .replace(/(^|[\s(])\*(\S[^*]*?)\*(?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

function barEditClip(s: string, n = 140): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length > n ? `${one.slice(0, n - 1)}…` : one;
}

/** The card's body: where the edit stands, and the change in short. */
function barEditBody(card: BarCard): string {
  const p = barEditPayload(card);
  const state = p.state || 'proposed';
  if (state === 'gone') {
    return '<div class="bar-edit-state bar-edit-gone">The old text is no longer in the note: it moved or was edited '
      + 'after this was proposed. Nothing is drawn. Decline it, or ask for a new one with Change.</div>';
  }
  if (state === 'waiting') {
    const what = p.new ? 'contains the new text' : 'no longer has the old text';
    return '<div class="bar-edit-state bar-edit-waiting">Accepted, waiting for the edit. The agent applies it; '
      + `this closes when ${barEsc(card.note_id)} ${what}.</div>`;
  }
  const old = barEsc(barEditClip(barEditPlain(p.old || '')));
  const change = p.new
    ? `<del>${old}</del> → <ins>${barEsc(barEditClip(barEditPlain(p.new)))}</ins>`
    : `delete <del>${old}</del>`;
  return `<div class="bar-edit-sum"><span class="bar-edit-drawn" data-bar-edit-drawn>Drawn in the note above as a tracked change.</span> ${change}</div>`;
}

/** Accept, Change, Decline and Later; Accept only while the old text is
 *  there, and only Later while an accepted edit waits. */
function barEditAnswers(card: BarCard, all: BarAnswer[]): BarAnswer[] {
  const state = barEditPayload(card).state || 'proposed';
  if (state === 'waiting') return all.filter((a) => a.verb === 'later');
  const offered = state === 'gone' ? ['change', 'decline', 'later'] : ['accept', 'change', 'decline', 'later'];
  return all.filter((a) => offered.includes(a.verb));
}

/** Draw the tracked change in the note: mark the old text, strike it, and
 *  show the new text after it. The marks are the bar's passage marks, so
 *  `barMarkPassage` clears them for the next card. */
function barEditDraw(doc: HTMLElement, card: BarCard): void {
  const p = barEditPayload(card);
  const state = p.state || 'proposed';
  doc.querySelectorAll('mark.bar-passage').forEach((m) => m.replaceWith(...Array.from(m.childNodes)));
  if (state === 'gone' || !p.old) return;
  const first = barMarkQuote(doc, barEditPlain(p.old));
  const marks = Array.from(doc.querySelectorAll<HTMLElement>('mark.bar-passage'));
  const said = document.querySelector<HTMLElement>('#answer-bar [data-bar-edit-drawn]');
  if (!first || !marks.length) {
    if (said) said.textContent = 'The old text could not be found in the note as drawn; the change is shown here.';
    return;
  }
  marks.forEach((m) => m.classList.add('bar-edit-old'));
  const last = marks[marks.length - 1];
  if (p.new) last.dataset.barEditNew = barEditPlain(p.new);
  first.scrollIntoView({ block: 'center' });
}

barRegisterKind('edit', {
  body: (card) => barEditBody(card),
  answers: (card, _draft, all) => barEditAnswers(card, all),
  noteShown: (doc, card) => barEditDraw(doc, card),
});

// The `accept` card in the bar: a whole item, accepted or sent back
// (FEAT-0174, TASK-0771). A plain script, loaded after answer-bar.js: no
// imports, no exports.
//
// The moves come from the sidecar, which reads them from the status row's
// table (`GET /api/notes/actions`); this file holds no list of statuses
// (REQ-0026). Each move is shown under one of the five answers: Accept for
// the forward move, Decline for the terminal one. Any other move, such as an
// issue's Defer, is one of the card's own options: pick it, then Accept.
// Defer is not Later; Later puts the card away and changes nothing.

interface BarItemMove { verb: string; to: string; answer: string; confirm?: boolean }
interface BarItemPayload { type?: string; status?: string; moves?: BarItemMove[]; review?: boolean }

function barItemPayload(card: BarCard): BarItemPayload {
  return (card.payload ?? {}) as BarItemPayload;
}

function barItemOwn(card: BarCard): BarItemMove[] {
  return (barItemPayload(card).moves ?? []).filter((m) => m.answer === 'option');
}

function barItemChosen(draft: BarDraft): string {
  return typeof draft.extra.move === 'string' ? draft.extra.move : '';
}

/** What each answer does to this note, and the card's own moves. */
function barItemBody(card: BarCard, draft: BarDraft): string {
  const p = barItemPayload(card);
  if (p.review) {
    return '<div class="bar-item-what">Accept records your review and asks the agent to close it out; '
      + 'its status stays with the agent. Change sends it back with one line.</div>';
  }
  const moves = p.moves ?? [];
  const said = moves.filter((m) => m.answer !== 'option')
    .map((m) => `${barEsc(m.answer === 'accept' ? 'Accept' : 'Decline')} makes it <b>${barEsc(m.to)}</b>`);
  const what = `<div class="bar-item-what">${barEsc(card.note_id)} is ${barEsc(p.status || '')}. ${said.join('; ')}${said.length ? '. ' : ''}Change sends it back with one line.</div>`;
  const chosen = barItemChosen(draft);
  const ownMoves = barItemOwn(card);
  const hint = !moves.some((m) => m.answer === 'accept') && ownMoves.length && !chosen
    ? '<div class="bar-item-what">Pick a move below to enable Accept: it has no move of its own.</div>' : '';
  const own = ownMoves.map((m, k) =>
    `<button type="button" class="bar-opt${chosen === m.verb ? ' sel' : ''}" data-bar-kind="move" data-move="${barEsc(m.verb)}">`
    + `<kbd>${k + 1}</kbd>${barEsc(m.verb)} → ${barEsc(m.to)}</button>`).join('');
  return what + hint + (own ? `<div class="bar-opts">${own}</div>` : '');
}

/** The answers that move something here: Accept (named after a picked own
 *  move), Decline when the note has one, Change and Later. */
function barItemAnswers(card: BarCard, draft: BarDraft, all: BarAnswer[]): BarAnswer[] {
  const p = barItemPayload(card);
  const has = (verb: string) => (p.moves ?? []).some((m) => m.answer === verb);
  const chosen = barItemChosen(draft);
  return all
    .filter((a) => a.verb === 'change' || a.verb === 'later'
      || (a.verb === 'accept' && (p.review || has('accept') || (barItemOwn(card).length > 0 && !!chosen)))
      || (a.verb === 'decline' && !p.review && has('decline')))
    .map((a) => (a.verb === 'accept' && chosen ? { ...a, label: chosen } : a));
}

function barItemPick(card: BarCard, draft: BarDraft, verb: string): BarDraft {
  const move = barItemOwn(card).find((m) => m.verb === verb);
  if (!move) return draft;
  return { ...draft, extra: { ...draft.extra, move: barItemChosen(draft) === verb ? '' : verb } };
}

barRegisterKind('accept', {
  body: (card, draft) => barItemBody(card, draft),
  answers: (card, draft, all) => barItemAnswers(card, draft, all),
  key: (card, draft, key) => {
    if (!/^[1-9]$/.test(key)) return null;
    const move = barItemOwn(card)[Number(key) - 1];
    return move ? barItemPick(card, draft, move.verb) : null;
  },
  click: (card, draft, target) => (target.dataset.move ? barItemPick(card, draft, target.dataset.move) : null),
  answerBody: (_card, draft, verb) => {
    const move = barItemChosen(draft);
    return verb === 'accept' && move ? { payload: { move } } : {};
  },
});

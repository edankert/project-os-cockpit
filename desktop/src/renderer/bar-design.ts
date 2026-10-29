// The `design` card in the bar: a design round's board is chosen and its
// comments sent (FEAT-0174, TASK-0772). A plain script, loaded after
// answer-bar.js: no imports, no exports.
//
// The round's HTML page is framed in the centre pane by the viewer, as any
// framed page is (ADR-0042), so no step opens a web browser. The bar holds
// the boards, the chosen one, the numbered comments pinned to boards, and
// Send. A board's own button chooses it; its Comment button pins a comment
// to it and leaves the choice alone.
//
// The framed page is sandboxed, so a click inside it cannot reach the
// cockpit. Pinning from a click on the page itself waits for the frame-to-
// window channel FEAT-0176's ADR (ADR-0046) decides.

interface BarDesignPayload { page?: string; boards?: string[] }
interface BarDesignComment { board: number; text: string }

function barDesignPayload(card: BarCard): BarDesignPayload {
  return (card.payload ?? {}) as BarDesignPayload;
}

/** The round's state in the draft: the chosen board, the comments, and the
 *  board whose comment box is open. */
function barDesignState(draft: BarDraft): { board: number; comments: BarDesignComment[]; pin: number; text: string } {
  const x = draft.extra;
  return {
    board: typeof x.board === 'number' ? x.board : 0,
    comments: Array.isArray(x.comments) ? (x.comments as BarDesignComment[]) : [],
    pin: typeof x.pin === 'number' ? x.pin : 0,
    text: typeof x.text === 'string' ? x.text : '',
  };
}

function barDesignWith(draft: BarDraft, patch: Record<string, unknown>): BarDraft {
  return { ...draft, extra: { ...draft.extra, ...patch } };
}

function barDesignBody(card: BarCard, draft: BarDraft): string {
  const boards = barDesignPayload(card).boards ?? [];
  const s = barDesignState(draft);
  const counts = boards.map((_, k) => s.comments.filter((c) => c.board === k + 1).length);
  // Two buttons per board: the board itself chooses it, and "Comment" pins a
  // comment to it. Commenting never changes which board is chosen.
  const chips = boards.map((b, k) =>
    `<span class="bar-board-pair"><button type="button" class="bar-opt bar-board${s.board === k + 1 ? ' sel' : ''}" data-bar-kind="choose" data-board="${k + 1}"`
    + ` title="Choose board ${barEsc(b)}"><kbd>${k + 1}</kbd>${barEsc(b)}`
    + `${counts[k] ? `<span class="bar-board-n">${counts[k]}</span>` : ''}</button>`
    + `<button type="button" class="bar-opt bar-board-comment" data-bar-kind="board" data-board="${k + 1}"`
    + ` title="Pin a comment to board ${barEsc(b)}; the chosen board stays as it is">Comment</button></span>`).join('');
  const name = s.board ? boards[s.board - 1] ?? '' : '';
  const n = s.comments.length;
  const sum = `<div class="bar-design-sum">${name ? `Board <b>${barEsc(name)}</b> chosen` : 'No board chosen yet'}`
    + ` · ${n} comment${n === 1 ? '' : 's'}`
    + `<button type="button" class="bar-opt bar-design-pin-btn" data-bar-kind="pin"${s.board ? '' : ' disabled'}><kbd>p</kbd>Pin a comment</button></div>`;
  const pin = s.pin
    ? `<div class="bar-design-pin"><input type="text" class="bar-design-text" data-bar-kind-text value="${barEsc(s.text)}"`
      + ` placeholder="Comment ${n + 1} on board ${barEsc(boards[s.pin - 1] ?? '')}"><span class="bar-design-hint">Enter pins · Esc closes</span></div>`
    : '';
  const list = n
    ? `<ol class="bar-design-comments">${s.comments.map((c) =>
      `<li><span class="bar-design-on">${barEsc(boards[c.board - 1] ?? '')}</span> ${barEsc(c.text)}</li>`).join('')}</ol>`
    : '';
  const where = '<div class="bar-design-where">The round\'s page is framed above. A click on a board\'s button here pins a comment to it.</div>';
  return `<div class="bar-design-boards">${chips}</div>${sum}${pin}${list}${where}`;
}

/** Send (Accept), Change (another round), Decline and Later. */
function barDesignAnswers(all: BarAnswer[]): BarAnswer[] {
  return all.filter((a) => a.verb !== 'reply').map((a) => (a.verb === 'accept' ? { ...a, label: 'Send' } : a));
}

function barDesignKey(card: BarCard, draft: BarDraft, key: string): BarDraft | null {
  const boards = barDesignPayload(card).boards ?? [];
  const s = barDesignState(draft);
  if (key === 'Enter') {
    if (!s.pin) return null;
    const text = s.text.trim();
    if (!text) return barDesignWith(draft, { pin: 0, text: '' });
    return barDesignWith(draft, { comments: [...s.comments, { board: s.pin, text }], pin: 0, text: '' });
  }
  if (key === 'Escape') return s.pin ? barDesignWith(draft, { pin: 0, text: '' }) : null;
  if (key === 'p') return s.board ? barDesignWith(draft, { pin: s.board, text: '' }) : null;
  if (/^[1-9]$/.test(key) && Number(key) <= boards.length) {
    // A number chooses that board. Pressing the chosen board's number again
    // keeps it chosen; choosing another number moves the choice.
    return barDesignWith(draft, { board: Number(key) });
  }
  return null;
}

function barDesignClick(card: BarCard, draft: BarDraft, target: HTMLElement): BarDraft | null {
  const boards = barDesignPayload(card).boards ?? [];
  const s = barDesignState(draft);
  if (target.dataset.barKind === 'pin') return s.board ? barDesignWith(draft, { pin: s.board, text: '' }) : null;
  const n = Number(target.dataset.board || 0);
  if (n < 1 || n > boards.length) return null;
  if (target.dataset.barKind === 'choose') return barDesignWith(draft, { board: n });
  // "Comment" on a board opens its comment box and leaves the choice alone.
  return barDesignWith(draft, { pin: n, text: '' });
}

function barDesignAnswerBody(draft: BarDraft, verb: string): Record<string, unknown> {
  if (verb !== 'accept' && verb !== 'change') return {};
  const s = barDesignState(draft);
  return { payload: { board: s.board || null, comments: s.comments } };
}

barRegisterKind('design', {
  body: (card, draft) => barDesignBody(card, draft),
  answers: (_card, _draft, all) => barDesignAnswers(all),
  key: barDesignKey,
  click: barDesignClick,
  answerBody: (_card, draft, verb) => barDesignAnswerBody(draft, verb),
  opens: (card) => {
    const page = barDesignPayload(card).page;
    return page ? `~view/${page}` : '';
  },
  mounted: (bar, _card, draft) => {
    if (!barDesignState(draft).pin) return;
    const input = bar.querySelector<HTMLInputElement>('input[data-bar-kind-text]');
    if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  },
});

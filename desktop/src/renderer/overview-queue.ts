// The overview is the queue, and a sitting steps through it (FEAT-0177,
// DES-0018 D10 and round 3 scenarios 9 and 10).
//
// Selecting a row on the overview's left pane opens its note and puts its
// card in the bar above the terminal. The sidecar makes the card
// (`POST /api/cockpit/cards/row`, `card_rows.py`). Once Edwin answers it he is
// back where he opened it: the answered row is gone, the next row is selected,
// and the bar's first line says what was sent ("Done: ISS-0131, Defer.").
// Esc goes back without answering, and the row stays. An item that came to
// him where he already was, such as an agent's card arriving while he reads,
// keeps him there; so does a permission prompt.
//
// The row goes only when the answer decided it: the window asks the sidecar
// for the overview again, and a row it still lists (an Accept that recorded
// a verdict, a Change) stays, with the bar saying "Recorded: … It still
// waits on you." A row's card left with Esc or Later is withdrawn, so the
// sidecar keeps no open card for a row nobody answered. Besides the
// overview, a view's Needs you list (the rows its badge counts) and the
// quiet bar's count buttons open an item the same way, and the bar's first
// line names that list. The project cards open no item that waits on
// Edwin: a prompt in one is answered where it is.
//
// A sitting is the bar stepping through the whole queue by itself, with the
// side panes hidden so the note has the room. It covers the open project
// (TASK-0781's assumption). An agent's own card comes first, then the rows
// in the order the left pane draws them. Esc ends it, and the panes return.
// A permission prompt from any project still reaches the bar during it.
//
// An item with several parts (three questions, a list of checks) is one card,
// and the bar sends it only once every part has an answer, so the queue
// moves on only after the last part is sent.
//
// Pure: `queueReduce` takes the state and an event and returns the new state
// and what the window should do (`QueueEffect`). `renderer.ts` fetches,
// navigates and paints. Declares no imports and no exports; loaded as a plain
// <script> after answer-bar.js and phase-list.js, whose globals it uses.
// Tested in `tests/overview-queue.test.mjs` and `tests/sitting.test.mjs`.

/** Who asked, on a card the sidecar made for an overview row
 *  (`card_rows.ASKER`). The bar shows such a card only while it is open. */
const QUEUE_ASKER = 'the overview';
/** The kind of a card no kind can answer: it opens the row and offers Later
 *  only, and it is not filed (`card_rows.ROW_ONLY_KIND`). */
const QUEUE_ROW_KIND = 'row';

/** One row of the overview's list, as the queue steps through it. */
interface QueueRow { id: string; title: string; type: string; verb: string; target: string; resting: boolean }
/** One step of a sitting: an agent's card, or an overview row. */
interface QueueItem { card?: BarCard; row?: QueueRow }
/** Where an item opened from a list goes back to. `rows` are the list's row
 *  IDs, in order, when it was opened, so the next row can be chosen. */
interface QueueFrom { rel: string; name: string; rowId: string; rows: string[] }
interface QueuePass { items: QueueItem[]; at: number; decided: number; rel: string }
interface QueueState {
  /** The project the state belongs to; a switch starts again. */
  ws: string;
  from: QueueFrom | null;
  /** The card open from the list or the sitting. */
  open: BarCard | null;
  /** What the bar says was sent, after a return. */
  said: string;
  pass: QueuePass | null;
  /** The page a return went back to. Arriving cards do not take Edwin
   *  away from it. */
  returnedTo: string;
}
type QueueEvent =
  | { type: 'open'; row: QueueRow; rows: string[]; rel: string; name: string }
  | { type: 'card'; card: BarCard }
  /** `decided` is false when the sidecar still lists the item after the
   *  answer: the answer was recorded, and the item still waits. */
  | { type: 'answered'; card: BarCard; verb: string; said: string; decided?: boolean }
  | { type: 'escape' }
  | { type: 'prompt' }
  | { type: 'sit'; items: QueueItem[]; rel: string };
/** What the window does after an event. Empty strings and null mean nothing. */
interface QueueEffect {
  /** Navigate here. */
  go: string;
  /** Select this row on the list; null leaves the selection alone. */
  select: string | null;
  /** Take this answered row off the list. */
  hide: string;
  /** Open this item next. */
  open: QueueItem | null;
  panes: '' | 'hide' | 'show';
  /** Whether the event was the queue's to handle (Esc). */
  handled: boolean;
  /** Withdraw this row's card: Edwin left it without answering, so the
   *  sidecar keeps no open card for it (`/api/cockpit/cards/row/withdraw`). */
  withdraw: string;
}

function queueInitial(ws: string): QueueState {
  return { ws, from: null, open: null, said: '', pass: null, returnedTo: '' };
}

function queueNoEffect(): QueueEffect {
  return { go: '', select: null, hide: '', open: null, panes: '', handled: false, withdraw: '' };
}

/** The filed card the overview asked for that is open now, which leaving
 *  without an answer withdraws; '' for an agent's card or none. */
function queueRowCardId(card: BarCard | null): string {
  return card && card.asked_by === QUEUE_ASKER && card.card_id ? card.card_id : '';
}

/** The rows a return steps through, as "Sit through all N" counts them: the
 *  counted rows, and the opened row itself if it was resting. A row resting
 *  under a planned phase is not owed yet, so neither Later nor an answer
 *  selects one. */
function queueStepRows(rows: readonly QueueRow[], id: string): string[] {
  return rows.filter((r) => !r.resting || r.id === id).map((r) => r.id);
}

/** A row of the overview's list by ID, from the obligations payload's items,
 *  for a list other than the overview (a badge's Needs you list, the bar's
 *  count buttons) that opens the same item. */
function queueItemRow(items: readonly PlItem[] | null | undefined, id: string): QueueRow | null {
  const it = (items ?? []).find((i) => i.id === id);
  if (!it) return null;
  return { id, title: it.title || id, type: it.type, verb: it.verb, target: it.rel || it.url || '', resting: !it.counted };
}

/** What the bar's first line calls a view's Needs you list, the list its
 *  badge counts: "Needs you on Issues". */
function queueListName(mode: string): string {
  return `Needs you on ${mode.charAt(0).toUpperCase()}${mode.slice(1)}`;
}

/** The row to select once `id` has gone: the one that took its place, or
 *  the last row when it was last, or '' when the list is empty. */
function queueNextRow(rows: readonly string[], id: string): string {
  const at = rows.indexOf(id);
  const rest = rows.filter((r) => r !== id);
  if (!rest.length) return '';
  if (at < 0) return rest[0];
  return rest[Math.min(at, rest.length - 1)];
}

/** The row after `id`, when `id` stays (Later): the next one, or `id`. */
function queueRowAfter(rows: readonly string[], id: string): string {
  const at = rows.indexOf(id);
  return at >= 0 && at + 1 < rows.length ? rows[at + 1] : id;
}

/** What the bar says was sent: "Done: ISS-0131, Defer." */
function queueSaidText(card: BarCard, verb: string, option: number | null, answers: BarAnswer[], ticked: string[] = []): string {
  if (verb === 'later') return `Later: ${card.note_id} is put off.`;
  const label = answers.find((a) => a.verb === verb)?.label ?? verb;
  // Every ticked option of a question that takes several (FEAT-0190).
  const chosen = ticked.length ? ticked.join(', ') : option ? (card.options ?? [])[option - 1] ?? '' : '';
  return `Done: ${card.note_id}, ${chosen || label}.`;
}

/** The same words for an answer the sidecar recorded without deciding the
 *  item: it is still listed, so it still waits. */
function queueSaidRecorded(said: string): string {
  return `${said.replace(/^Done:/, 'Recorded:')} It still waits on you.`;
}

/** The left pane's rows in the order it draws them: each active phase's
 *  rows, the No phase line, then the rows resting under planned phases. The
 *  one "agent requests" line stands for each open request, so the queue
 *  steps through them one by one. */
function queueRows(model: PlModel, items: readonly PlItem[] | null | undefined): QueueRow[] {
  const out: QueueRow[] = [];
  const push = (w: PlWait): void => {
    if (w.id) {
      out.push({ id: w.id, title: w.title, type: w.type, verb: w.verb, target: w.target, resting: w.resting });
      return;
    }
    if (w.type !== AGENT_REQUEST_KIND) return;
    for (const it of items ?? []) {
      if (it.counted && it.type === AGENT_REQUEST_KIND && it.id) {
        out.push({ id: it.id, title: it.title || it.id, type: it.type, verb: it.verb, target: it.rel || it.url || '', resting: false });
      }
    }
  };
  for (const r of model.active) r.waiting.forEach(push);
  model.noPhase.forEach(push);
  for (const r of model.planned) r.waiting.forEach(push);
  return out;
}

/** What a sitting steps through: the agents' own cards first, then every
 *  counted row. A row resting for a later phase is not owed yet. */
function queuePassItems(cards: readonly BarCard[], rows: readonly QueueRow[]): QueueItem[] {
  const own = cards.filter((c) => c.asked_by !== QUEUE_ASKER && c.card_id).map((card) => ({ card }));
  return [...own, ...rows.filter((r) => !r.resting).map((row) => ({ row }))];
}

/** The card for a row the sidecar gave none for: it opens the row and
 *  offers Later only, like `card_rows.row_only_card`. */
function queueRowOnlyCard(row: QueueRow): BarCard {
  return {
    card_id: '', kind: QUEUE_ROW_KIND, note_id: row.id, note_rel: row.target,
    title: `${row.verb} ${row.id}: ${row.title}`, asked_by: QUEUE_ASKER,
    body: 'The bar cannot answer this item. Open it to act on it there, or put it off with Later.',
  };
}

/** Whether two cards are the same card. A card that is not filed has no ID,
 *  so its note tells it apart. */
function queueSameCard(a: BarCard | null, b: BarCard): boolean {
  return a !== null && (a.card_id || '') === (b.card_id || '') && a.note_id === b.note_id;
}

function queueEndPass(s: QueueState, pass: QueuePass, said: string): { state: QueueState; fx: QueueEffect } {
  return {
    state: { ...s, pass: null, open: null, from: null, said, returnedTo: pass.rel },
    fx: { ...queueNoEffect(), go: pass.rel, panes: 'show', handled: true },
  };
}

function queueReduce(s: QueueState, ev: QueueEvent): { state: QueueState; fx: QueueEffect } {
  const none = queueNoEffect();
  switch (ev.type) {
    case 'open': {
      // Another row's card left open is left unanswered: it is withdrawn.
      const left = s.open && s.open.note_id !== ev.row.id ? queueRowCardId(s.open) : '';
      return {
        state: { ...s, from: { rel: ev.rel, name: ev.name, rowId: ev.row.id, rows: ev.rows.slice() }, open: null, said: '', returnedTo: '' },
        fx: { ...none, select: ev.row.id, withdraw: left },
      };
    }
    case 'card':
      return { state: { ...s, open: ev.card }, fx: none };
    case 'answered': {
      const sit = s.pass;
      // Only the card the queue opened moves it on. Another card answered
      // meanwhile, such as an agent's that came in, leaves it where it is.
      if (!queueSameCard(s.open, ev.card)) return { state: s, fx: none };
      const later = ev.verb === 'later';
      // Later, or an answer the sidecar recorded without deciding the item:
      // the row stays on the list.
      const kept = later || ev.decided === false;
      // A row's card put off with Later is withdrawn; the row is what stays.
      const withdraw = later ? queueRowCardId(ev.card) : '';
      if (sit) {
        const item = sit.items[sit.at];
        const decided = sit.decided + (kept ? 0 : 1);
        const at = sit.at + 1;
        const hide = !kept && item?.row ? item.row.id : '';
        if (at >= sit.items.length) {
          const end = queueEndPass(s, { ...sit, decided }, `Sitting over: ${decided} decided.`);
          return { state: end.state, fx: { ...end.fx, hide, withdraw } };
        }
        return {
          state: { ...s, open: null, said: ev.said, pass: { ...sit, at, decided } },
          fx: { ...none, hide, open: sit.items[at], handled: true, withdraw },
        };
      }
      const from = s.from;
      if (!from) return { state: s, fx: none };
      return {
        state: { ...s, from: null, open: null, said: ev.said, returnedTo: from.rel },
        fx: {
          ...none, go: from.rel, handled: true, withdraw,
          hide: kept ? '' : from.rowId,
          select: kept ? queueRowAfter(from.rows, from.rowId) : queueNextRow(from.rows, from.rowId),
        },
      };
    }
    case 'escape': {
      // Esc leaves the open row's card unanswered, so it is withdrawn.
      const withdraw = queueRowCardId(s.open);
      if (s.pass) {
        const end = queueEndPass(s, s.pass, `Sitting ended: ${s.pass.decided} decided.`);
        return { state: end.state, fx: { ...end.fx, withdraw } };
      }
      const from = s.from;
      if (!from) return { state: s, fx: none };
      return {
        state: { ...s, from: null, open: null, said: '', returnedTo: from.rel },
        fx: { ...none, go: from.rel, select: from.rowId, handled: true, withdraw },
      };
    }
    case 'prompt':
      // A permission prompt is answered where it is. It moves nobody, and
      // whatever was open from the list stays open behind it.
      return { state: s, fx: none };
    case 'sit': {
      if (!ev.items.length) return { state: { ...s, said: 'Nothing waits on you.' }, fx: none };
      const pass: QueuePass = { items: ev.items.slice(), at: 0, decided: 0, rel: ev.rel };
      // A row's card open from the list is left for the sitting: withdrawn,
      // and filed again when the sitting reaches its row.
      return {
        state: { ...s, from: null, open: null, said: '', returnedTo: '', pass },
        fx: { ...none, panes: 'hide', open: pass.items[0], handled: true, withdraw: queueRowCardId(s.open) },
      };
    }
    default:
      return { state: s, fx: none };
  }
}

/** The bar's cards with the open one shown: a card the overview asked for is
 *  listed only while it is open, and the open card is placed first. Returns
 *  the index to show, or -1 to leave the bar's own choice. */
function queuePlaceCards(cards: readonly BarCard[], s: QueueState): { cards: BarCard[]; index: number } {
  const open = s.open;
  const keep = cards.filter((c) => c.asked_by !== QUEUE_ASKER || (open !== null && c.card_id === open.card_id));
  if (!open) return { cards: keep, index: -1 };
  const at = open.card_id ? keep.findIndex((c) => c.card_id === open.card_id) : -1;
  if (at >= 0) return { cards: keep, index: at };
  return { cards: [open, ...keep], index: 0 };
}

/** The bar's first lines while the queue is in use: what was sent, then
 *  where Edwin came from and that Esc goes back, or the sitting's progress. */
function queueBarLine(s: QueueState): string {
  let out = s.said ? `<div class="bar-sent">${barEsc(s.said)}</div>` : '';
  const sit = s.pass;
  if (sit) {
    const n = sit.items.length;
    const pips = sit.items.map((_, k) => `<span class="${k < sit.at ? 'done' : k === sit.at ? 'cur' : ''}"></span>`).join('');
    out += `<div class="bar-from bar-pass"><b>Sitting</b> · ${Math.min(sit.at + 1, n)} of ${n} <span class="bar-pips">${pips}</span>`
      + '<span class="bar-grow"></span><span>Esc ends the sitting · a blocking prompt still reaches you</span></div>';
  } else if (s.from) {
    out += `<div class="bar-from">← From ${barEsc(s.from.name)} · answering brings you back · Esc goes back without answering</div>`;
  }
  return out;
}

/** A prompt as the bar reads it, the fields this file needs. */
interface QueuePrompt { approval_id: string; agent?: string; status: string }

/** The prompts the bar shows: the open project's, and while a sitting hides
 *  the Projects panel, every other project's too, each naming its project. */
function queuePrompts<T extends QueuePrompt>(
  byWs: ReadonlyMap<string, readonly T[]>, active: string, passing: boolean, names: Readonly<Record<string, string>> = {},
): T[] {
  const live = (list: readonly T[] | undefined): T[] =>
    (list ?? []).filter((p) => p.status === 'open' || p.status === 'handed-to-terminal');
  const own = live(byWs.get(active));
  if (!passing) return own;
  const others: T[] = [];
  for (const [ws, list] of byWs) {
    if (ws === active) continue;
    for (const p of live(list)) others.push({ ...p, agent: `${p.agent || 'Claude'} in ${names[ws] || ws}` });
  }
  return [...own, ...others];
}

/** Which project a prompt belongs to, so the answer goes to its sidecar. */
function queuePromptWs<T extends QueuePrompt>(byWs: ReadonlyMap<string, readonly T[]>, approvalId: string): string {
  for (const [ws, list] of byWs) if (list.some((p) => p.approval_id === approvalId)) return ws;
  return '';
}

// A card no kind can answer offers Later only (TASK-0779).
barRegisterKind(QUEUE_ROW_KIND, {
  answers: (_card, _draft, all) => all.filter((a) => a.verb === 'later'),
});

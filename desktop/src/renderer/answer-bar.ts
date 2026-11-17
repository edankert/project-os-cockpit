// The bar above the terminal: the one place Edwin answers what waits on him
// in the open project (FEAT-0172, DES-0018 round 3).
//
// A card that grows (D6, option B). With nothing waiting it is one quiet
// line that offers what he can start. With something waiting it is a card:
// the request, the note and passage it is about, its options, and the five
// answers, Accept, Change, Reply, Decline and Later (D1), each with a key.
// A permission prompt in the open project comes first; the same prompt stays
// in its project card on the left, and answering either clears both.
//
// Pure: these functions turn data into HTML strings and decide what is
// showing. `renderer.ts` fetches, mounts and sends. Declares no imports and
// no exports, as `renderer.ts` is loaded as a plain <script>; these are
// globals, tested in `tests/answer-bar.test.mjs`.

interface BarAnswer { verb: string; label: string; key: string }
interface BarPart { title: string; passage?: { quote?: string; heading?: string }; options?: string[] }
interface BarCard {
  card_id: string;
  kind: string;
  note_id: string;
  note_rel: string;
  passage?: { quote?: string; heading?: string };
  title: string;
  body?: string;
  options?: string[];
  parts?: BarPart[];
  asked_by?: string;
  assumption?: string;
  changed_since_asked?: boolean;
  /** Set when the card lapsed into its assumption (FEAT-0178). */
  lapse?: { assumption?: string; hours?: number; at?: string };
  payload?: Record<string, unknown>;
}
interface BarPrompt {
  approval_id: string; tool: string; prompt: string; agent?: string; status: string; session_id?: string;
  /** Set when an agent inside the session made the call. */
  agent_id?: string;
  /** The call's arguments as the approval record keeps them. A Bash or an
   *  Agent call carries `description`: Claude's own line on why. */
  input?: { description?: unknown } | null;
}
/** The item a session works on now, as the sidecar's Now trail names it
 *  (FEAT-0163): `source` is `prompt` or `session` when the session wrote it,
 *  `focus` when it is only the snapshot's focus. */
interface BarNow { source?: string; item?: { id: string; title: string } | null }
interface BarStart { verb: string; count: number }
/** What the person has chosen so far on the card on screen. */
interface BarDraft {
  option: number | null; parts: ({ option: number | null; text: string } | null)[]; part: number; mode: '' | 'change' | 'reply'; text: string;
  /** A kind's own state while the card is on screen: a step's result, a
   *  chosen board (TASK-0761). Sent as the answer's `payload`. */
  extra: Record<string, unknown>;
}

/** What one kind of card adds to the bar (TASK-0761). Every field is
 *  optional: a kind with no entry, or a field left out, behaves as a
 *  question. A kind lives in its own `bar-<kind>.ts`, loaded after this file,
 *  and calls `barRegisterKind` once. */
interface BarKind {
  /** HTML drawn under the request, in place of the question's options. */
  body?: (card: BarCard, draft: BarDraft) => string;
  /** The answers this kind offers, if not the five. */
  answers?: (card: BarCard, draft: BarDraft, all: BarAnswer[]) => BarAnswer[];
  /** A key the kind handles while the bar has focus: the new draft, or null
   *  to let the bar handle it. */
  key?: (card: BarCard, draft: BarDraft, key: string) => BarDraft | null;
  /** A click on an element in the card with `data-bar-kind="…"`: the new
   *  draft, or null. */
  click?: (card: BarCard, draft: BarDraft, target: HTMLElement) => BarDraft | null;
  /** Fields added to the answer's body. */
  answerBody?: (card: BarCard, draft: BarDraft, verb: string) => Record<string, unknown>;
  /** After the bar is drawn: for a kind that mounts something (a frame). */
  mounted?: (bar: HTMLElement, card: BarCard, draft: BarDraft) => void;
  /** After the card's note is drawn above the bar and its passage marked:
   *  for a kind that draws into the note (a tracked change). */
  noteShown?: (doc: HTMLElement, card: BarCard, draft: BarDraft) => void;
  /** What the centre pane opens for this card, if not its note: a design
   *  round's page in the viewer, `~view/<page>` (FEAT-0174). */
  opens?: (card: BarCard) => string;
}

const BAR_KINDS: Record<string, BarKind> = {};

function barRegisterKind(kind: string, handlers: BarKind): void {
  BAR_KINDS[kind] = handlers;
}

/** The kind's handlers; a kind with none is a question. */
function barKind(card: BarCard | null): BarKind {
  return (card && BAR_KINDS[card.kind]) || {};
}

const BAR_ANSWERS_DEFAULT: BarAnswer[] = [
  { verb: 'accept', label: 'Accept', key: 'a' },
  { verb: 'change', label: 'Change', key: 'c' },
  { verb: 'reply', label: 'Reply', key: 'r' },
  { verb: 'decline', label: 'Decline', key: 'd' },
  { verb: 'later', label: 'Later', key: 'l' },
];

/** What a card asks for, in words, by kind. */
const BAR_KIND_LABEL: Record<string, string> = {
  question: 'asks', accept: 'asks you to accept', edit: 'proposes an edit', checks: 'asks you to check',
  design: 'asks you to choose', widget: 'sent a widget', triage: 'asks you to triage',
};

function barEsc(s: unknown): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function barEmptyDraft(card: BarCard | null): BarDraft {
  return { option: null, parts: (card?.parts ?? []).map(() => null), part: 0, mode: '', text: '', extra: {} };
}

/** Who asked, as a person reads it: `agent` and `model:…` labels shortened. */
function barWho(asked: string | undefined): string {
  const a = (asked || '').trim();
  if (!a || a === 'agent') return 'An agent';
  if (a.startsWith('model:')) return a.slice('model:'.length);
  return a.replace(/^agent:/, '');
}

/** The note and passage a card is about, as a trail: `REQ-0109 › "…"`. */
function barWhere(card: BarCard, part?: BarPart): string {
  const p = part?.passage && (part.passage.quote || part.passage.heading) ? part.passage : card.passage;
  const bit = p?.heading ? p.heading : p?.quote ? `“${p.quote.length > 60 ? `${p.quote.slice(0, 57)}…` : p.quote}”` : '';
  return `${card.note_id}${bit ? ` › ${bit}` : ''}`;
}

/** The quiet line: nothing waits here; what can be started, with the same
 *  counts the left pane's rows give; prompts waiting in other projects.
 *  `lapsed` counts cards that lapsed into their assumption (FEAT-0178);
 *  `sit` is how many rows a sitting would step through (FEAT-0177). */
function barQuietHtml(project: string, starts: BarStart[], elsewhere: number, lapsed = 0, sit = 0): string {
  const startBtns = starts.filter((s) => s.count > 0)
    .map((s) => `<button type="button" class="bar-start" data-bar-start="${barEsc(s.verb)}">${barEsc(s.verb)} ${s.count}</button>`).join('')
    + (sit > 0 ? `<button type="button" class="bar-start bar-sit" data-bar-act="sit"><kbd>s</kbd>Sit through all ${sit}</button>` : '');
  const other = elsewhere > 0
    ? `<span class="bar-elsewhere">${elsewhere} prompt${elsewhere === 1 ? '' : 's'} in other projects, in their cards on the left</span>` : '';
  const lapsedBtn = lapsed > 0
    ? `<button type="button" class="bar-start bar-lapsed-open" data-bar-act="show-lapsed">${lapsed} lapsed into the agent's assumption</button>` : '';
  return `<div class="bar-quiet"><span class="bar-quiet-text">Nothing waits on you in ${barEsc(project || 'this project')}.</span>${startBtns}${lapsedBtn}${other}`
    + '<button type="button" class="bar-ask" data-bar-act="ask-agent">Ask the agent…</button></div>';
}

/** The step the prompt's session is on, when the Now trail is that
 *  session's own and the call is the main session's. An agent's call, or a
 *  trail that is only the snapshot's focus, names no step. */
function barPromptStep(p: BarPrompt, sessionId: string | null | undefined,
  now: BarNow | null | undefined): { id: string; title: string } | null {
  if (!now?.item || (now.source !== 'prompt' && now.source !== 'session')) return null;
  if (!sessionId || p.session_id !== sessionId || p.agent_id) return null;
  return now.item;
}

/** A permission prompt, at the front of the bar. Approve · Deny, as on its
 *  project card; both answer the one approval record. Under the command:
 *  Claude's own line on why, when the call carries one, and the step the
 *  session is on. The agent's last message is not shown: neither the
 *  approval record nor the session tracker keeps it (FEAT-0172, Known
 *  limits). */
function barPromptHtml(p: BarPrompt, more: number, step: { id: string; title: string } | null = null): string {
  const handed = p.status === 'handed-to-terminal';
  const why = typeof p.input?.description === 'string' ? p.input.description.trim() : '';
  return `<div class="bar-card bar-prompt" data-approval="${barEsc(p.approval_id)}">`
    + `<div class="bar-top"><b>${barEsc(p.agent || 'Claude')}</b> wants to run <span class="bar-tool">${barEsc(p.tool)}</span>`
    + `${more > 0 ? `<span class="bar-more">and ${more} more waiting</span>` : ''}</div>`
    + (why ? `<div class="bar-why">Why, in Claude's words: ${barEsc(why)}</div>` : '')
    + (step ? `<div class="bar-step">Working on ${barEsc(step.id)} ${barEsc(step.title)}</div>` : '')
    + `<pre class="bar-cmd">${barEsc(p.prompt)}</pre>`
    + (handed
      ? '<div class="bar-note">Claude stopped waiting for the cockpit: answer in the terminal.</div>'
      : '<div class="bar-opts"><button type="button" class="bar-opt go" data-bar-act="approve"><kbd>a</kbd>Approve</button>'
        + '<button type="button" class="bar-opt" data-bar-act="deny"><kbd>d</kbd>Deny</button></div>')
    + '</div>';
}

/** The answers a card offers: its kind's, or the five; a lapsed card has no
 *  Later. The drawing and the keys both read this. */
function barOffered(card: BarCard, draft: BarDraft, answers: BarAnswer[] = BAR_ANSWERS_DEFAULT): BarAnswer[] {
  const kind = barKind(card);
  const given = kind.answers ? kind.answers(card, draft, answers) : answers;
  return card.lapse ? given.filter((a) => a.verb !== 'later') : given;
}

/** Whether an answer can be sent now. On a card with several questions,
 *  every answer but Later and Decline waits until each question has one.
 *  A button drawn disabled and its key both follow this (FEAT-0172 review:
 *  the key used to send what the button refused). */
function barAnswerEnabled(card: BarCard, draft: BarDraft, verb: string): boolean {
  const parts = card.parts ?? [];
  if (!parts.length || verb === 'later' || verb === 'decline') return true;
  return draft.parts.length === parts.length && draft.parts.every((p) => p !== null);
}

/** The status line after an answer the sidecar took. `after` is the card
 *  the sidecar returned. A card still open waits for the agent (an accepted
 *  edit, FEAT-0174), so nothing was written into the note yet. A Decline on
 *  a note the cockpit guessed for a question dialog is not written into it
 *  (TASK-0816); the sidecar says so with `answer.into_note`. */
function barAnsweredStatus(noteId: string, verb: string,
  after: { status?: string; answer?: { into_note?: boolean } } | undefined): string {
  if (verb === 'later') return 'Put away until the next pause, an hour, or a change to its note';
  if (after?.status === 'open') return `Sent; the card stays until the agent has done it in ${noteId}`;
  if (after?.answer?.into_note === false) return `Declined; nothing written into ${noteId}, which was only a guess`;
  return `Answered; written into ${noteId}`;
}

/** How long to wait before looking again for a card put away with Later,
 *  from the sidecar's `next_due`, or null for no timer. A second is added:
 *  the sidecar's times are to the second, and a card is due at its time,
 *  not before it. */
function barDueDelay(nextDue: string | null | undefined, now: number): number | null {
  if (!nextDue) return null;
  const at = Date.parse(nextDue);
  if (Number.isNaN(at)) return null;
  return Math.min(Math.max(0, at - now) + 1000, 2 ** 31 - 1);
}

/** Where a quote sits in a run of text nodes: for each node it touches, the
 *  characters to mark. The quote is matched with whitespace collapsed and
 *  case folded, as a reader sees the note; the offsets are the raw text's,
 *  so a run of spaces or a newline before or inside the quote is counted
 *  as it is in the node. */
function barQuoteSpans(texts: string[], quote: string): { node: number; from: number; to: number }[] {
  const want = quote.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!want) return [];
  let flat = '';
  // For each character of `flat`, the node and the offset it came from.
  const from: [number, number][] = [];
  let space = false;
  texts.forEach((t, n) => {
    for (let i = 0; i < t.length; i += 1) {
      if (/\s/.test(t[i])) {
        if (space) continue;
        space = true;
        flat += ' ';
        from.push([n, i]);
        continue;
      }
      space = false;
      const low = t[i].toLowerCase();
      for (let j = 0; j < low.length; j += 1) { flat += low[j]; from.push([n, i]); }
    }
  });
  const at = flat.indexOf(want);
  if (at < 0) return [];
  const [n0, i0] = from[at];
  const [n1, i1] = from[at + want.length - 1];
  const out: { node: number; from: number; to: number }[] = [];
  for (let n = n0; n <= n1; n += 1) {
    const a = n === n0 ? i0 : 0;
    const b = n === n1 ? i1 + 1 : texts[n].length;
    if (b > a) out.push({ node: n, from: a, to: b });
  }
  return out;
}

/** One card: who asks and about what, the request, its options and the
 *  five answers. Several questions are shown one at a time, with pips. */
function barCardHtml(card: BarCard, index: number, total: number, draft: BarDraft,
  answers: BarAnswer[] = BAR_ANSWERS_DEFAULT, busy = false, lapsedCount = 0): string {
  const parts = card.parts ?? [];
  const part = parts.length ? parts[Math.min(draft.part, parts.length - 1)] : undefined;
  const options = part ? part.options ?? [] : card.options ?? [];
  const chosen = part ? draft.parts[draft.part]?.option ?? null : draft.option;
  const pips = parts.length > 1
    ? `<span class="bar-pips">${parts.map((_, k) => `<span class="${draft.parts[k] ? 'done' : k === draft.part ? 'cur' : ''}"></span>`).join('')}</span>` : '';
  const count = total > 1 ? `<span class="bar-count">${index + 1} of ${total}</span>` : '';
  const top = `<div class="bar-top"><b>${barEsc(barWho(card.asked_by))}</b> ${barEsc(BAR_KIND_LABEL[card.kind] || 'asks')}`
    + `${parts.length > 1 ? ` · question ${draft.part + 1} of ${parts.length}` : ''} ${pips}`
    + `<a class="bar-where" href="#" data-bar-act="open-note">${barEsc(barWhere(card, part))}</a>`
    + (card.changed_since_asked ? '<span class="bar-changed" title="The note was edited after this was asked">changed since asked</span>' : '')
    + `${count}<span class="bar-grow"></span><span class="bar-keys">j / k move · Esc closes words</span></div>`;
  const title = `<div class="bar-q">${barEsc(part ? part.title : card.title)}</div>`;
  // The questions already answered stay on screen, so an answer given a
  // moment ago can be read back before the card is sent.
  const given = parts.map((p, k) => {
    const a = draft.parts[k];
    if (!a || k === draft.part) return '';
    const said = a.option ? (p.options ?? [])[a.option - 1] ?? '' : a.text;
    return `<li><span class="bar-given-q">${barEsc(p.title)}</span> → ${barEsc(said)}</li>`;
  }).join('');
  const answered = given ? `<ol class="bar-given">${given}</ol>` : '';
  const body = !part && card.body ? `<div class="bar-body">${barEsc(card.body)}</div>` : '';
  const assume = card.lapse
    ? `<div class="bar-assume bar-lapsed">No answer came in ${barEsc(card.lapse.hours ?? 24)} hours, so the agent went on with: ${barEsc(card.lapse.assumption)}. Answer to overturn it; the lapse stays on the record.</div>`
    : card.assumption ? `<div class="bar-assume">If you do not answer: ${barEsc(card.assumption)}</div>` : '';
  const kind = barKind(card);
  const opts = kind.body ? '' : options.map((o, k) =>
    `<button type="button" class="bar-opt${chosen === k + 1 ? ' sel' : ''}" data-bar-option="${k + 1}"><kbd>${k + 1}</kbd>${barEsc(o)}</button>`).join('');
  const ans = barOffered(card, draft, answers).map((a) => {
    const off = busy || !barAnswerEnabled(card, draft, a.verb);
    return `<button type="button" class="bar-ans bar-ans-${barEsc(a.verb)}" data-bar-answer="${barEsc(a.verb)}"${off ? ' disabled' : ''}><kbd>${barEsc(a.key)}</kbd>${barEsc(a.label)}</button>`;
  }).join('');
  // A lapsed card is a view Edwin chose to enter; it has its own way out
  // (TASK-0788). A card that is not lapsed says how many are lapsed, so the
  // count is never visible only when nothing else waits.
  const back = card.lapse
    ? '<button type="button" class="bar-ans bar-ans-back" data-bar-act="leave-lapsed"><kbd>Esc</kbd>Back</button>' : '';
  const lapsedLine = !card.lapse && lapsedCount > 0
    ? `<span class="bar-lapsed-count" title="They open from this bar once nothing else waits">${lapsedCount} more lapsed into the agent's assumption</span>` : '';
  const words = draft.mode
    ? `<div class="bar-words"><textarea class="bar-text" data-bar-text placeholder="${draft.mode === 'change' ? 'What to change' : 'Your reply'}">${barEsc(draft.text)}</textarea>`
      + `<button type="button" class="bar-opt go" data-bar-act="send-words"${busy ? ' disabled' : ''}><kbd>⌘⏎</kbd>Send ${draft.mode === 'change' ? 'the change' : 'the reply'}</button></div>`
    : '';
  return `<div class="bar-card" data-card="${barEsc(card.card_id)}">${top}${answered}${title}${body}${assume}`
    + (kind.body ? `<div class="bar-kind bar-kind-${barEsc(card.kind)}">${kind.body(card, draft)}</div>` : '')
    + (opts ? `<div class="bar-opts">${opts}</div>` : '')
    + `${words}<div class="bar-answers">${ans}${back}${lapsedLine}</div></div>`;
}

/** Which cards the bar shows, and whether the lapsed view is still on
 *  (TASK-0788). The lapsed view is left when no card has lapsed, and when
 *  an open card is waiting: a question asked meanwhile is never hidden
 *  behind it. */
function barLapsedView(showLapsed: boolean, lapsed: BarCard[], open: BarCard[]): { show: boolean; cards: BarCard[] } {
  const show = showLapsed && lapsed.length > 0 && open.length === 0;
  return { show, cards: show ? lapsed : open };
}

/** The body a card's answer is sent with, from the draft and the verb. */
function barAnswerBody(card: BarCard, draft: BarDraft, verb: string): Record<string, unknown> {
  const body: Record<string, unknown> = { card_id: card.card_id, verb };
  if ((card.parts ?? []).length) {
    if (verb !== 'later' && verb !== 'decline') {
      body.parts = draft.parts.map((p) => p ?? { option: null, text: '' });
    } else if (draft.parts.every((p) => p !== null)) {
      body.parts = draft.parts;
    }
  } else if (draft.option) {
    body.option = draft.option;
  }
  if (draft.text.trim()) body.text = draft.text.trim();
  const kind = barKind(card);
  if (kind.answerBody) Object.assign(body, kind.answerBody(card, draft, verb));
  else if (Object.keys(draft.extra).length) body.payload = draft.extra;
  return body;
}

/** Pick an option on the card on screen. With several questions it answers
 *  the current one and moves to the next unanswered. */
function barPick(card: BarCard, draft: BarDraft, n: number): BarDraft {
  const parts = card.parts ?? [];
  if (!parts.length) {
    const max = (card.options ?? []).length;
    return n >= 1 && n <= max ? { ...draft, option: draft.option === n ? null : n } : draft;
  }
  const part = parts[draft.part];
  if (!part || n < 1 || n > (part.options ?? []).length) return draft;
  const answered = draft.parts.slice();
  answered[draft.part] = { option: n, text: '' };
  const next = answered.findIndex((p) => p === null);
  return { ...draft, parts: answered, part: next >= 0 ? next : draft.part };
}

/** The verbs the waiting rows count, as the quiet bar's starts: one per
 *  verb, in the order the rows first give them. */
function barStarts(items: { verb: string; counted?: boolean }[]): BarStart[] {
  const out: BarStart[] = [];
  for (const it of items) {
    if (it.counted === false || !it.verb) continue;
    const found = out.find((s) => s.verb === it.verb);
    if (found) found.count += 1; else out.push({ verb: it.verb, count: 1 });
  }
  return out;
}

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
interface BarPart {
  title: string; passage?: { quote?: string; heading?: string }; options?: string[];
  /** The question's short name, from Claude Code's dialog ("Horns"). */
  header?: string;
  /** This question takes any number of its options (FEAT-0190). */
  several?: boolean;
  /** The dialog's own names for the options (TASK-0861). */
  labels?: string[];
}
interface BarCard {
  card_id: string;
  kind: string;
  note_id: string;
  note_rel: string;
  passage?: { quote?: string; heading?: string };
  title: string;
  body?: string;
  options?: string[];
  /** As on a part, for a card with one question. */
  several?: boolean;
  labels?: string[];
  parts?: BarPart[];
  asked_by?: string;
  assumption?: string;
  changed_since_asked?: boolean;
  /** Set when the card lapsed into its assumption (FEAT-0178). */
  lapse?: { assumption?: string; hours?: number; at?: string };
  payload?: Record<string, unknown>;
  /** Added by the sidecar when it lists the cards: the note's title and its
   *  last pictures, as `/docs/` URLs (2026-11-20). */
  note_title?: string;
  pictures?: { url: string; name: string }[];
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
/** What the person has chosen so far for one question. `option` is the choice
 *  of a question that takes one; `options` the ticks of one that takes
 *  several, in rising order, and absent when nothing is ticked. */
interface BarChoice { option: number | null; options?: number[]; text: string }
/** What the person has chosen so far on the card on screen. */
interface BarDraft {
  option: number | null; options?: number[]; parts: (BarChoice | null)[]; part: number; mode: '' | 'change' | 'reply'; text: string;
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

/** Whether a card is a question: a kind with no file of its own, which
 *  Claude Code's question dialog and `cockpit ask` file. A question card
 *  has a note box under each of its questions, which takes the place of
 *  Change and Reply on it (the bar's redesign, 2026-11-20). */
function barIsQuestion(card: BarCard | null): boolean {
  return !!card && !BAR_KINDS[card.kind] && !BAR_PLAIN_KINDS.has(card.kind);
}

/** Kinds the sidecar answers itself but the bar draws with the plain card
 *  and all five answers. An issue at triage keeps Change and Reply: they
 *  send words to the session without moving the issue (`card_triage.py`).
 *  The independent review of FEAT-0184 found it drawn as a question. */
const BAR_PLAIN_KINDS: ReadonlySet<string> = new Set(['triage']);

/** Whether an option asks for words in the note box: the agent's question
 *  dialog has a notes field, and its options say "say in the note field". */
const BAR_ASKS_FOR_NOTE = /\bnotes? (field|box)\b/i;

function barOptionAsksForNote(option: string | undefined): boolean {
  return !!option && BAR_ASKS_FOR_NOTE.test(option);
}

/** The current question's option number and note, on a card with several
 *  questions or with one. */
function barCurrentAnswer(card: BarCard, draft: BarDraft): BarChoice {
  if ((card.parts ?? []).length) return draft.parts[draft.part] ?? { option: null, text: '' };
  return { option: draft.option, ...(draft.options ? { options: draft.options } : {}), text: draft.text };
}

/** The numbers chosen for a question: its ticks, or its one option. */
function barChosenNumbers(several: boolean | undefined, a: { option: number | null; options?: number[] } | null | undefined): number[] {
  if (!a) return [];
  if (several) return a.options ?? [];
  return a.option ? [a.option] : [];
}

/** The chosen options that ask for words in the note box. */
function barAskingForNote(several: boolean | undefined, a: BarChoice | null | undefined, options: string[] | undefined): string[] {
  return barChosenNumbers(several, a).map((n) => (options ?? [])[n - 1]).filter((o) => barOptionAsksForNote(o));
}

/** The labels of every ticked option on the card, for the sentence shown
 *  after sending (FEAT-0190). */
function barTickedNames(card: BarCard, draft: BarDraft): string[] {
  const parts = card.parts ?? [];
  if (!parts.length) return card.several ? barListNames(card, draft.options ?? []) : [];
  return parts.flatMap((p, k) => (p.several ? barListNames(p, draft.parts[k]?.options ?? []) : []));
}

/** The questions whose chosen option asks for a note that is still empty,
 *  numbered from 1. A card with one question gives [1] or []. */
function barNotesOwed(card: BarCard, draft: BarDraft): number[] {
  const parts = card.parts ?? [];
  if (!parts.length) {
    return barAskingForNote(card.several, barCurrentAnswer(card, draft), card.options).length && !draft.text.trim() ? [1] : [];
  }
  const out: number[] = [];
  parts.forEach((p, k) => {
    const a = draft.parts[k];
    if (a && barAskingForNote(p.several, a, p.options).length && !a.text.trim()) out.push(k + 1);
  });
  return out;
}

/** The draft with the current question's note set. On a card with several
 *  questions a question with neither an option nor a note is unanswered. */
function barSetNote(card: BarCard, draft: BarDraft, text: string): BarDraft {
  const parts = card.parts ?? [];
  if (!parts.length) return { ...draft, text };
  const answered = draft.parts.slice();
  const was = answered[draft.part];
  answered[draft.part] = barChoice(was?.option ?? null, was?.options ?? [], text);
  return { ...draft, parts: answered };
}

/** One question's choice on a card with several, or null when there is
 *  nothing in it. */
function barChoice(option: number | null, options: number[], text: string): BarChoice | null {
  if (option === null && !options.length && !text.trim()) return null;
  return { option, ...(options.length ? { options } : {}), text };
}

/** The draft showing question `k` (from 0), kept within the card. */
function barGoPart(card: BarCard, draft: BarDraft, k: number): BarDraft {
  const n = (card.parts ?? []).length;
  if (n < 2) return draft;
  return { ...draft, part: Math.max(0, Math.min(n - 1, k)) };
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

/** A project with prompts waiting, named on the quiet line. */
interface BarElsewhere { id: string; name: string; count: number }

/** The quiet line (redrawn 2026-11-20): nothing waits here, what the
 *  session is on, what can be started with the counts the left pane's rows
 *  give, prompts waiting in other projects by name, and the ways in.
 *  `elsewhere` is a count, or the projects with prompts; `lapsed` counts
 *  cards that lapsed into their assumption (FEAT-0178); `sit` is how many
 *  rows a sitting would step through (FEAT-0177); `now` is the Now trail
 *  (FEAT-0163). */
function barQuietHtml(project: string, starts: BarStart[], elsewhere: number | BarElsewhere[], lapsed = 0, sit = 0,
  now: BarNow | null = null): string {
  // The project is named by its tab and the left pane; here only on hover.
  const state = `<span class="bar-qstate" title="Nothing waits on you in ${barEsc(project || 'this project')}"><span class="bar-qdot"></span><b>Nothing waits on you</b></span>`;
  const own = now?.item && (now.source === 'prompt' || now.source === 'session');
  const doing = now?.item
    ? `<span class="bar-sep"></span><span class="bar-now" title="${barEsc(now.item.title)}"><span class="bar-now-lead">${own ? 'The session is on' : 'Focus:'} <b>${barEsc(now.item.id)}</b></span>`
      + `<span class="bar-now-title">${barEsc(now.item.title)}</span></span>` : '';
  const startBtns = starts.filter((st) => st.count > 0)
    .map((st) => `<button type="button" class="bar-start" data-bar-start="${barEsc(st.verb)}"><b>${st.count}</b> to ${barEsc(st.verb.toLowerCase())}</button>`).join('');
  const lapsedBtn = lapsed > 0
    ? `<button type="button" class="bar-start bar-lapsed-open" data-bar-act="show-lapsed" title="${lapsed === 1 ? 'A card' : `${lapsed} cards`} lapsed into the agent's assumption; open to overturn"><b>${lapsed}</b> lapsed</button>` : '';
  const other = typeof elsewhere === 'number'
    ? (elsewhere > 0 ? `<span class="bar-elsewhere">${elsewhere} prompt${elsewhere === 1 ? '' : 's'} in other projects, in their cards on the left</span>` : '')
    : elsewhere.filter((e) => e.count > 0).map((e) => `<button type="button" class="bar-start bar-elsewhere" data-bar-act="open-ws" data-bar-ws="${barEsc(e.id)}">`
      + `<b>${e.count}</b> prompt${e.count === 1 ? '' : 's'} in ${barEsc(e.name)}</button>`).join('');
  const sitBtn = sit > 0 ? `<button type="button" class="bar-ans bar-quiet-btn bar-sit" data-bar-act="sit"><kbd>s</kbd>Sit through all ${sit}</button>` : '';
  return `<div class="bar-quiet"><span class="bar-qleft">${state}${doing}</span><span class="bar-qright">${startBtns}${lapsedBtn}${other}${sitBtn}`
    + '<button type="button" class="bar-ask" data-bar-act="ask-agent">Ask the agent…</button></span></div>';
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
  // On a question card the note box under each question carries your own
  // words, so Change and Reply are not offered there.
  const given = kind.answers ? kind.answers(card, draft, answers)
    : barIsQuestion(card) ? answers.filter((a) => a.verb !== 'change' && a.verb !== 'reply') : answers;
  return card.lapse ? given.filter((a) => a.verb !== 'later') : given;
}

/** Whether an answer can be sent now. On a card with several questions,
 *  every answer but Later and Decline waits until each question has one.
 *  A button drawn disabled and its key both follow this (FEAT-0172 review:
 *  the key used to send what the button refused). */
function barAnswerEnabled(card: BarCard, draft: BarDraft, verb: string): boolean {
  const parts = card.parts ?? [];
  if (verb === 'later' || verb === 'decline') return true;
  // A card with one question can be accepted as it stands: with no options
  // it is a yes-or-no question, and Accept is the yes. One that takes several
  // options needs a tick or a note, or the record would not say which.
  if (!parts.length) return !card.several || !!draft.options?.length || !!draft.text.trim();
  // A question with a note and no option counts as answered.
  return draft.parts.length === parts.length
    && draft.parts.every((p, k) => p !== null && (barChosenNumbers(parts[k].several, p).length > 0 || !!p.text.trim()));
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
  answers: BarAnswer[] = BAR_ANSWERS_DEFAULT, busy = false, lapsedCount = 0, base = '', receive: string | null = null): string {
  if (barIsQuestion(card)) return barQuestionHtml(card, index, total, draft, answers, busy, lapsedCount, base, receive);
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
    + `${count}<span class="bar-grow"></span><span class="bar-keys">${barIsQuestion(card)
      ? `${options.length ? `1–${options.length} choose · ` : ''}n note${parts.length > 1 ? ' · ↑ ↓ question' : ''}${total > 1 ? ' · j / k card' : ''}`
      : 'j / k move · Esc closes words'}</span></div>`;
  const title = `<div class="bar-q">${barEsc(part ? part.title : card.title)}</div>`;
  // The questions already answered stay on screen, so an answer given a
  // moment ago can be read back before the card is sent.
  const given = parts.map((p, k) => {
    const a = draft.parts[k];
    if (!a || k === draft.part) return '';
    const said = [a.option ? (p.options ?? [])[a.option - 1] ?? '' : '', a.text.trim()].filter(Boolean).join(' — ');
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

/** One option as the bar draws it: a label, and the description after the
 *  first ": " when the label before it is short. Claude Code's dialog sends
 *  "label: description"; `cockpit ask` marks its proposal " (proposed)", and
 *  the dialog its pick "(Recommended)". */
function barSplitOption(o: string): { label: string; desc: string; mark: string } {
  let text = o;
  let mark = '';
  // Claude Code's dialog ends a label with "(Recommended)", and the plugin
  // joins "label: description", so the words followed by ": " or the end
  // mark where the label stops, even when the label has a colon of its own.
  // Quoted inside a description they are left alone (review of FEAT-0184).
  const marked = /\s*\((Recommended|proposed)\)(: |$)/i.exec(text);
  if (marked) {
    mark = marked[1].toLowerCase() === 'proposed' ? 'proposed' : 'recommended';
    return { label: text.slice(0, marked.index).trim(), desc: text.slice(marked.index + marked[0].length).trim(), mark };
  }
  const at = text.indexOf(': ');
  if (at > 0 && at <= 60) return { label: text.slice(0, at).trim(), desc: text.slice(at + 2).trim(), mark };
  return { label: text.trim(), desc: '', mark };
}

/** How long an option with no description may be in a list of names;
 *  `LABEL_LIMIT` in `cards.py`. */
const BAR_NAME_LIMIT = 120;

/** An option as the bar shows it: the label and description on its row, and
 *  `name`, which lists and sentences use. */
interface BarOption { name: string; label: string; desc: string; mark: string }

/** The options of a question. One that takes several names them as the
 *  sidecar's record does (`option_names` in `cards.py`, TASK-0861): by the
 *  dialog's own labels when the card has them, and all of them by their full
 *  text when two would get the same name. */
function barOptions(q: { options?: string[]; labels?: string[]; several?: boolean }): BarOption[] {
  const options = q.options ?? [];
  if (!q.several) return options.map((o) => { const sp = barSplitOption(o); return { name: sp.label, ...sp }; });
  const given = q.labels?.length === options.length ? q.labels : null;
  const named = options.map((o, i) => {
    let base = given?.[i] ?? '';
    let described = base !== o;
    if (!given) {
      const marked = /\s*\((?:recommended|proposed)\)(?=: |$)/i.exec(o);
      const at = o.indexOf(': ');
      const end = marked ? marked.index + marked[0].length : at > 0 && at <= 60 ? at : o.length;
      base = o.slice(0, end).trim();
      described = !!o.slice(end + 2).trim();
    }
    const mark = /\s*\((recommended|proposed)\)$/i.exec(base);
    return {
      name: described || base.length <= BAR_NAME_LIMIT ? base : `${base.slice(0, BAR_NAME_LIMIT - 1).trimEnd()}…`,
      label: mark ? base.slice(0, mark.index).trim() : base,
      desc: described ? o.slice(base.length).replace(/^:/, '').trim() : '',
      mark: mark ? mark[1].toLowerCase() : '',
    };
  });
  if (new Set(named.map((n) => n.name)).size === named.length) return named;
  return options.map((o) => ({ name: o, label: o, desc: '', mark: '' }));
}

/** The names of the chosen options, for a list: a name with a comma is
 *  quoted, as in the record, when the question takes several. */
function barListNames(q: { options?: string[]; labels?: string[]; several?: boolean }, numbers: number[]): string[] {
  const all = barOptions(q);
  return numbers.map((n) => all[n - 1]?.name ?? '').map((name) => (q.several && name.includes(',') ? `"${name}"` : name));
}

/** A question card (the bar's redesign, 2026-11-20): a header naming who
 *  asks and the note, a list of the questions on the left when there are
 *  several, the question on screen with the note's pictures, its options
 *  and a note box, and a footer whose Accept says how many are answered. */
function barQuestionHtml(card: BarCard, index: number, total: number, draft: BarDraft,
  answers: BarAnswer[], busy: boolean, lapsedCount: number, base: string, receive: string | null): string {
  const parts = card.parts ?? [];
  const many = parts.length > 1;
  const part = parts.length ? parts[Math.min(draft.part, parts.length - 1)] : undefined;
  const options = part ? part.options ?? [] : card.options ?? [];
  const now = barCurrentAnswer(card, draft);
  const owed = barNotesOwed(card, draft);
  const several = part ? !!part.several : !!card.several;
  const ticked = barChosenNumbers(several, now);

  const asks = many ? `asks you ${parts.length} questions` : 'asks';
  const p = part?.passage && (part.passage.quote || part.passage.heading) ? part.passage : card.passage;
  const where = p?.heading ? p.heading : p?.quote ? `“${p.quote.length > 80 ? `${p.quote.slice(0, 77)}…` : p.quote}”` : '';
  const head = `<div class="bar-qhead"><span class="bar-qwho"><span class="bar-qdot"></span><b>${barEsc(barWho(card.asked_by))}</b> ${asks}</span>`
    + `<a class="bar-notechip" href="#" data-bar-act="open-note" title="Open ${barEsc(card.note_id)} in the centre pane"><b>${barEsc(card.note_id)}</b>`
    + `${card.note_title ? `<span>${barEsc(card.note_title)}</span>` : ''}</a>`
    + (card.changed_since_asked ? '<span class="bar-changed" title="The note was edited after this was asked">changed since asked</span>' : '')
    + (total > 1 ? `<span class="bar-count">card ${index + 1} of ${total}</span>` : '')
    + '<span class="bar-grow"></span>'
    + `<span class="bar-keys">${options.length ? `<kbd>1</kbd>–<kbd>${options.length}</kbd> ${several ? 'tick, any number' : 'choose'} · ` : ''}<kbd>n</kbd> note`
    + `${many ? ' · <kbd>↑</kbd><kbd>↓</kbd> question' : ''}${total > 1 ? ' · <kbd>j</kbd><kbd>k</kbd> card' : ''}${card.lapse ? '' : ' · <kbd>⌘⏎</kbd> accept'}</span></div>`;

  const assume = card.lapse
    ? `<div class="bar-assume bar-lapsed">No answer came in ${barEsc(card.lapse.hours ?? 24)} hours, so the agent went on with: ${barEsc(card.lapse.assumption)}. Answer to overturn it; the lapse stays on the record.</div>`
    : card.assumption ? `<div class="bar-assume">If you do not answer: ${barEsc(card.assumption)}</div>` : '';

  const list = many ? `<nav class="bar-qlist" aria-label="Questions">${parts.map((q, k) => {
    const a = draft.parts[k];
    const owes = owed.includes(k + 1);
    const names = barListNames(q, barChosenNumbers(q.several, a)).join(', ');
    // Several ticked labels are shortened so the row stays one row.
    const label = q.several && names ? barFirstWords(names) : names;
    const said = owes ? `note owed · ${label}` : [label, a?.text.trim() ? (label ? '+ note' : 'note') : ''].filter(Boolean).join(' ');
    const state = owes ? 'owes' : a ? 'done' : '';
    // The dialog's short name, or the question's first words.
    const name = q.header || barFirstWords(q.title);
    return `<button type="button" class="bar-qrow${k === draft.part ? ' cur' : ''}${state ? ` ${state}` : ''}" data-bar-act="part" data-bar-part="${k}" title="${barEsc(q.title)}"${k === draft.part ? ' aria-current="true"' : ''}>`
      + `<span class="bar-qn">${state === 'done' ? '✓' : k + 1}</span><span class="bar-qname">${barEsc(name)}</span>`
      + `<span class="bar-qsaid">${said ? barEsc(said) : 'not answered'}</span></button>`;
  }).join('')}</nav>` : '';

  const pictures = (card.pictures ?? []).map((pic) =>
    `<a class="bar-pic" href="#" data-bar-act="open-note" title="${barEsc(pic.name)}: opens ${barEsc(card.note_id)} in the centre pane">`
    + `<img src="${barEsc(base + pic.url)}" alt="${barEsc(pic.name)}" loading="lazy"></a>`).join('');
  const body = !many && card.body ? `<div class="bar-body">${barEsc(card.body)}</div>` : '';
  const shownOptions = barOptions(part ?? card);
  const opts = options.map((o, k) => {
    const sp = shownOptions[k];
    const sel = ticked.includes(k + 1);
    return `<button type="button" class="bar-qopt${several ? ' several' : ''}${sel ? ' sel' : ''}" role="${several ? 'checkbox' : 'radio'}" aria-checked="${sel}" data-bar-option="${k + 1}">`
      + `<kbd>${k + 1}</kbd>`
      + (several ? `<span class="bar-qbox" aria-hidden="true">${sel ? '✓' : ''}</span>` : '')
      + `<span class="bar-qlab">${barEsc(sp.label)}${sp.mark ? `<span class="bar-qmark">${sp.mark}</span>` : ''}</span>`
      + (barOptionAsksForNote(o) ? '<span class="bar-qwants">asks for a note</span>' : '')
      + (sp.desc ? `<span class="bar-qdesc">${barEsc(sp.desc)}</span>` : '') + '</button>';
  }).join('');
  const main = `<div class="bar-qmain">${body}<div class="bar-q">${barEsc(part ? part.title : card.title)}</div>`
    + (where ? `<a class="bar-qwhere" href="#" data-bar-act="open-note">${barEsc(card.note_id)} › ${barEsc(where)}</a>` : '')
    + (pictures ? `<div class="bar-pics">${pictures}</div>` : '')
    + (opts ? `<div class="bar-qopts" role="${several ? 'group' : 'radiogroup'}"${several ? ' aria-label="Options, any number"' : ''}>${opts}</div>` : '')
    + `${barNoteHtml(card, draft, part ? draft.part : null, options, busy, several, shownOptions)}</div>`;

  // The answers, Accept last and strongest. On a card with several
  // questions it says how far you are.
  const offered = barOffered(card, draft, answers);
  const done = parts.filter((_, k) => draft.parts[k] !== null && draft.parts[k] !== undefined).length;
  const btns = offered.filter((a) => a.verb !== 'accept').concat(offered.filter((a) => a.verb === 'accept')).map((a) => {
    const off = busy || !barAnswerEnabled(card, draft, a.verb);
    const label = a.verb === 'accept' && many
      ? (done === parts.length ? `${a.label} · send ${parts.length} answers` : `${a.label} · ${done} of ${parts.length} answered`) : a.label;
    return `<button type="button" class="bar-ans bar-ans-${barEsc(a.verb)}${a.verb === 'accept' ? ' bar-primary' : ''}" data-bar-answer="${barEsc(a.verb)}"${off ? ' disabled' : ''}><kbd>${barEsc(a.key)}</kbd>${barEsc(label)}</button>`;
  }).join('');
  const nav = many
    ? `<button type="button" class="bar-ans bar-quiet-btn" data-bar-act="part-prev"${draft.part === 0 ? ' disabled' : ''}><kbd>↑</kbd>Previous</button>`
      + `<button type="button" class="bar-ans bar-quiet-btn" data-bar-act="part-next"${draft.part >= parts.length - 1 ? ' disabled' : ''}><kbd>↓</kbd>Next question</button>` : '';
  const status = owed.length
    ? `<span class="bar-owed">${many ? `Question ${owed.join(' and ')} asks` : several ? 'A ticked option asks' : 'The option you chose asks'} for a note that is still empty</span>`
    : !card.lapse && lapsedCount > 0
      ? `<span class="bar-lapsed-count" title="They open from this bar once nothing else waits">${lapsedCount} more lapsed into the agent's assumption</span>` : '';
  const back = card.lapse ? '<button type="button" class="bar-ans bar-ans-back" data-bar-act="leave-lapsed"><kbd>Esc</kbd>Back</button>' : '';
  // What the agent receives (TASK-0820): the sidecar's own wording, asked
  // for as Edwin answers; `receive` is null while the box is closed.
  const open = receive !== null;
  const toggle = `<button type="button" class="bar-ans bar-quiet-btn bar-receive-btn" data-bar-act="receive" aria-expanded="${open}"><kbd>w</kbd>What the agent receives</button>`;
  const shown = open
    ? `<div class="bar-receive"><pre id="bar-receive-text" class="bar-receive-text">${barEsc(receive || '…')}</pre></div>` : '';
  // The answers keep to the right when the footer wraps.
  const foot = `<div class="bar-qfoot">${nav}${toggle}${status}<span class="bar-qbtns">${back}${btns}</span></div>`;

  return `<div class="bar-card bar-qcard" data-card="${barEsc(card.card_id)}">${head}${assume}`
    + `<div class="bar-qbody${many ? '' : ' single'}">${list}${main}</div>${shown}${foot}</div>`;
}

/** A question's first words, for the list when it has no short name. */
function barFirstWords(title: string, max = 32): string {
  const t = title.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > 12 ? cut.slice(0, space) : cut).replace(/[\s,.;:]+$/, '')}…`;
}

/** The note box under a question card's question. It turns amber when the chosen option asks for a
 *  note and none is written. `k` is the question's index, or null on a card
 *  with one question. */
function barNoteHtml(card: BarCard, draft: BarDraft, k: number | null, options: string[], busy: boolean,
  several = false, shown: BarOption[] = []): string {
  const a = barCurrentAnswer(card, draft);
  const asking = barAskingForNote(several, a, options);
  const owes = asking.length > 0 && !a.text.trim();
  const labels = barChosenNumbers(several, a).filter((n) => barOptionAsksForNote(options[n - 1]))
    .map((n) => `“${shown[n - 1]?.name ?? ''}”`).join(' and ');
  const what = owes ? `${labels} ${asking.length > 1 ? 'ask' : 'asks'} you to say more. Write it here.`
    : options.length
      ? `Note${k !== null ? ` on question ${k + 1}` : ''} (optional). It goes to the agent with your choice.`
      : 'Note (optional). It goes to the agent with your answer.';
  return `<div class="bar-notebox${owes ? ' owes' : ''}"><label for="bar-note">${barEsc(what)}</label>`
    + `<textarea id="bar-note" class="bar-note-text" data-bar-note rows="2"${busy ? ' disabled' : ''} placeholder="${owes ? 'What the agent asked you to say' : 'Anything the options do not cover'}">${barEsc(a.text)}</textarea>`
    + '</div>';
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
  const parts = card.parts ?? [];
  const sends = verb !== 'later' && verb !== 'decline';
  if (parts.length) {
    // Decline and Later send the typed notes and no ticks (FEAT-0190).
    const kept = sends ? draft.parts
      : draft.parts.map((p, k) => (p && parts[k]?.several ? barChoice(null, [], p.text) : p));
    if (sends) {
      body.parts = kept.map((p, k) => (parts[k]?.several
        ? { option: null, options: p?.options ?? [], text: p?.text ?? '' } : p ?? { option: null, text: '' }));
    } else if (kept.every((p) => p !== null)) {
      body.parts = kept;
    } else if (verb === 'decline' && !draft.text.trim()) {
      // A Decline before every question is answered goes as one answer for
      // the whole card, so the notes typed so far travel as its words.
      // Without this Edwin's reason was dropped (review of FEAT-0184).
      const notes = draft.parts.map((p, k) => (p?.text?.trim() ? `Question ${k + 1}: ${p.text.trim()}` : ''))
        .filter(Boolean);
      if (notes.length) body.text = notes.join('\n');
    }
  } else if (card.several) {
    if (sends && draft.options?.length) body.options = draft.options;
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
 *  the current one and stays on it, so a note can follow; ↓, Next or the
 *  list moves on (2026-11-20). */
function barPick(card: BarCard, draft: BarDraft, n: number): BarDraft {
  const parts = card.parts ?? [];
  // A question that takes several options: this one is ticked or unticked and
  // the others are left alone (FEAT-0190).
  const toggled = (was: number[]): number[] => (was.includes(n) ? was.filter((x) => x !== n) : [...was, n].sort((a, b) => a - b));
  if (!parts.length) {
    const max = (card.options ?? []).length;
    if (n < 1 || n > max) return draft;
    if (!card.several) return { ...draft, option: draft.option === n ? null : n };
    const { options: was = [], ...rest } = draft;
    const ticks = toggled(was);
    return { ...rest, ...(ticks.length ? { options: ticks } : {}) };
  }
  const part = parts[draft.part];
  if (!part || n < 1 || n > (part.options ?? []).length) return draft;
  // The question stays on screen, so a note can be added to the choice; a
  // second pick of the same option takes it back. Moving on is ↓ or Next.
  const answered = draft.parts.slice();
  const was = answered[draft.part];
  const text = was?.text ?? '';
  answered[draft.part] = part.several ? barChoice(null, toggled(was?.options ?? []), text)
    : barChoice(was?.option === n ? null : n, [], text);
  return { ...draft, parts: answered };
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

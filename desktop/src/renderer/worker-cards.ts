// One card per worker in the right pane, below the context (FEAT-0167 /
// TASK-0703). It replaces the band above the terminal (FEAT-0163), and keeps
// what the band's rows read: the tickets each worker read, wrote and created
// (TASK-0690), the call it runs now (TASK-0689) and its meters (TASK-0700).
//
// A card has four lines (DES-0017, plate 3):
//
// 1. a ring for how full the worker's context window is, its name, its model
//    and its cost so far;
// 2. what it is doing now and for how long, or "Waiting for your permission"
//    when a permission prompt is held for it;
// 3. its to-do list as squares, which TASK-0705 draws; empty until then;
// 4. the two or three notes it touched last.
//
// Each worker has one colour, by its kind: main blue, planner orange, Explore
// purple, the independent reviewer teal, and any other kind the next of four
// further colours in the order it started. The colour is a slot name here;
// `renderer.css` maps each slot to its `--worker-*` token.
//
// **This file works nothing out on the network.** It decides what each card
// says and in what order; `renderer.ts` fetches and lays out.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

interface WkItem { id: string; title: string; status: string; type: string; rel: string | null }
interface WkNow {
  source: string;
  item: WkItem | null;
  parent: WkItem | null;
  phase: WkItem | null;
  is_focus: boolean;
  focus: WkItem | null;
}
interface WkMark { first: string; last: string; count: number }
interface WkTicket {
  id: string; rel: string | null; first: string; last: string;
  title?: string; status?: string;
  read?: WkMark; write?: WkMark; create?: WkMark;
}
interface WkCall { tool: string; words: string; started: string }
/** An agent's context, cache and cost, read by the sidecar from the agent's
 *  own transcript (TASK-0700). `cache` is the shape `cacheBadge` reads. */
interface WkMeters {
  context_tokens: number;
  /** Only when the agent runs on the session's model, whose window is known. */
  context_pct?: number;
  cost_usd: number;
  model?: string | null;
  cache?: object | null;
}
/** One square on line 3: a note in the overview's phase-item shape
 *  (DES-0004), served as `squares` on each worker (TASK-0705). */
interface WkSquare {
  id?: string; title: string; rel?: string; status: string;
  bucket: 'done' | 'in_progress' | 'backlog'; type: string;
  severity?: string; state?: 'delivered' | 'dropped' | 'deferred' | 'doing' | 'unproven' | null; attn?: boolean;
}
/** The note a worker is on, as the sidecar names it (TASK-0705), the phase
 *  that note belongs to, '' for none (TASK-0709), and its title and path for
 *  the overview's Now, in detail (TASK-0710). `check` is the check text when
 *  the note is an issue that waits on your check (TASK-0809). */
interface WkOn { id: string; type: string; phase?: string; title?: string; rel?: string | null; check?: string }
interface WkAgent {
  id: string; type: string; description: string; started: string;
  running?: WkCall | null; tickets?: WkTicket[]; ended?: string;
  meters?: WkMeters;
  on?: WkOn | null; squares?: WkSquare[];
}
/** The session's own cost reading, from the statusline (`AgentCostSnapshot`). */
interface WkSessionCost { used_percentage?: number; total_cost_usd?: number; context_window_size?: number }
interface WkSession {
  session_id?: string;
  live: boolean;
  agent: string | null;
  state?: string | null;
  model?: string | null;
  running?: WkCall | null;
  cost?: WkSessionCost | null;
  tickets?: WkTicket[];
  agents?: WkAgent[];
  agents_done?: WkAgent[];
  on?: WkOn | null; squares?: WkSquare[];
  /** Null with no estimate, and absent from a sidecar older than TASK-0847. */
  estimate?: WkEstimate | null;
  /** The turn is over and a helper still works (TASK-0850). */
  helper_running?: boolean;
  /** When the prompt that started this turn arrived. */
  prompt_started?: string | null;
  /** Absent from a sidecar older than the split, and before the first turn. */
  share?: WkShare | null;
}
/** One model's part of a session's estimated cost; `agents` is how many
 *  sub-agents ran on it, given on the sub-agents' rows only. */
interface WkShareModel { model: string | null; cost_usd: number; agents?: number }
/** The session's estimated cost split between the main session and every
 *  sub-agent it ran, by model, read by the sidecar from the transcripts at
 *  list prices (`agent_meters.share`). The cards work out the percentages. */
interface WkShare {
  main: { cost_usd: number; by_model: WkShareModel[] };
  agents: { count: number; cost_usd: number; by_model: WkShareModel[] };
}
/** When the agent says you are needed again, as the sidecar serves it from
 *  the session's estimate file (TASK-0847). Times are UTC. */
interface WkEstimate {
  back: string; earliest: string; latest: string; updated: string;
  may_need?: string | null; finished?: string | null; item?: string | null;
  /** The first expected time, to say how far it has moved; absent from a
   *  sidecar older than TASK-0851. */
  first?: string | null;
  /** When the job began; absent from a sidecar older than TASK-0855, and null
   *  when the file's is unusable. */
  started?: string | null;
}
/** The estimate as a bar (TASK-0855), each part a fraction of its width. The
 *  width runs from the start of the job to the latest time, or to now once
 *  that has passed. */
interface WkBar {
  /** The time gone, up to the latest time. */
  gone: number;
  /** Where the job could finish: from the earliest to the latest time. */
  softStart: number; softWidth: number;
  /** The expected time. */
  best: number;
  /** The time past the latest one, drawn from where the soft end stops. */
  over: number;
}
/** The estimate as a card says it: main's line, a project card's few words,
 *  and the hover. */
interface WkBack {
  line: string; brief: string; title: string;
  /** The expected time and the range around it, ms since the epoch, with
   *  what may need you sooner; null on a `Working for …` line, which has no
   *  estimate behind it (TASK-0851). */
  time: { back: number; earliest: number; latest: number; mayNeed: string } | null;
  /** Null on a `Working for …` line, and with no usable start time. */
  bar: WkBar | null;
}
/** A permission prompt held for a worker (FEAT-0159). No `agent_id` is main's. */
interface WkHeld { session_id?: string; agent_id?: string; tool: string }

/** The most that happened to a ticket: a create outranks a write, a write a read. */
type WkHow = 'created' | 'wrote' | 'read';

interface WkNoteRow { id: string; title: string; rel: string | null; how: WkHow; last: string; tip: string }

interface WkCard {
  /** `main`, or the agent's id. */
  key: string;
  /** What the card calls the worker: `main`, or the agent's kind. */
  name: string;
  /** The colour slot: main, planner, explore, reviewer, or other-1 to other-4. */
  colour: string;
  main: boolean;
  done: boolean;
  /** The model as a person writes it, `Opus 5.5`; '' when unknown. */
  model: string;
  /** How full the context window is, 0 to 100, or null when not known. */
  pct: number | null;
  ringTitle: string;
  /** `$44.10` for main, from the statusline; `~$3.10` for an agent, an estimate. */
  cost: string;
  costTitle: string;
  /** The cache reading `cacheBadge` reads, for the session or the agent. */
  cache: object | null;
  /** Main's card only: how the session's cost splits between main and its
   *  sub-agents, `main 71% · sub-agents 29% (Opus 21%, Sonnet 8%)`, and the
   *  amounts on hover; '' when the sidecar sent no split, and on an agent's. */
  share: string;
  shareTitle: string;
  /** Line 2. `held` paints it red and outlines the card. */
  doing: string;
  doingTitle: string;
  /** Line 2 in a few words, for a project card: `editing FEAT-0163.md`,
   *  `running a command`, `waiting for you` (TASK-0737). */
  brief: string;
  held: boolean;
  /** Main's card only: when you are needed again, or null (TASK-0848). */
  back: WkBack | null;
  /** Line 3: the tasks of the feature the worker is on, in order; empty
   *  when the worker is on no note (TASK-0705). */
  squares: WkSquare[];
  /** The ID of the note the worker is on, which line 3 rings; '' for none. */
  on: string;
  /** That note's kind, title and path, which the overview's Now, in detail
   *  heads its card with (TASK-0710); '' and null when unknown. */
  onType: string;
  onTitle: string;
  onRel: string | null;
  /** The phase that note belongs to, where the overview's phase list puts
   *  this worker's dot; '' for none (TASK-0709). */
  phase: string;
  /** The check that note waits on you for, when it is an issue that does;
   *  '' otherwise (TASK-0809). */
  check: string;
  /** Line 4: the notes touched last, newest first. */
  notes: WkNoteRow[];
  /** The note the context shows when this card is selected: the newest
   *  ticket, or null for main, whose note is the Now item. */
  note: { id: string; rel: string | null } | null;
}

/** At most this many notes on a card's line 4. */
const WORKER_CARD_NOTES = 3;
/** The kinds with a colour of their own; every other kind takes the next
 *  `other-N` in the order it started. */
const WORKER_COLOUR_BY_KIND: Record<string, string> = {
  main: 'main', planner: 'planner', explore: 'explore',
  'independent-reviewer': 'reviewer', reviewer: 'reviewer',
};
const WORKER_OTHER_COLOURS = 4;

/** A note ID at the start of a file name: `TASK-0703-…` or `CHG-20261026-…`. */
const WK_NOTE_FILE = /^(CHG-\d{8}|[A-Z]+-\d+)(?:-|\.md$)/;

function ticketHow(t: WkTicket): WkHow {
  if (t.create) return 'created';
  if (t.write) return 'wrote';
  return 'read';
}

/** A ticket's tooltip: its title, and every read, write and create with counts. */
function ticketTitle(t: WkTicket): string {
  const done: string[] = [];
  if (t.create) done.push('created');
  if (t.write) done.push(`written ${t.write.count}×`);
  if (t.read) done.push(`read ${t.read.count}×`);
  const head = t.title ? `${t.id} ${t.title}` : t.id;
  return `${head}${t.status ? ` (${t.status})` : ''} — ${done.join(', ')}`;
}

/** The notes a worker touched, newest first. */
function newestTickets(tickets: WkTicket[] | undefined): WkTicket[] {
  return [...(tickets ?? [])].sort((a, b) => Date.parse(b.last) - Date.parse(a.last));
}

function noteRows(tickets: WkTicket[] | undefined, max: number = WORKER_CARD_NOTES): WkNoteRow[] {
  return newestTickets(tickets).slice(0, max).map((t) => ({
    id: t.id, title: t.title || '', rel: t.rel, how: ticketHow(t), last: t.last, tip: ticketTitle(t),
  }));
}

/** The colour slot for each kind, in the order the workers started. */
function workerColours(kinds: string[]): Map<string, string> {
  const out = new Map<string, string>();
  let other = 0;
  for (const raw of kinds) {
    const kind = raw.toLowerCase();
    if (out.has(kind)) continue;
    const own = WORKER_COLOUR_BY_KIND[kind];
    out.set(kind, own ?? `other-${(other++ % WORKER_OTHER_COLOURS) + 1}`);
  }
  return out;
}

/** `claude-opus-5-5` reads `Opus 5.5`, `claude-fable-5` `Fable 5`; anything
 *  else, a Codex model among them, is shown as the sidecar names it. */
function modelName(id: string | null | undefined): string {
  if (!id) return '';
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?(?:\[[^\]]*\])?$/.exec(id);
  if (!m) return id;
  const family = m[1].charAt(0).toUpperCase() + m[1].slice(1);
  return `${family} ${m[2]}${m[3] ? `.${m[3]}` : ''}`;
}

/** A token count as a card writes it: `840`, `227k`, `1.2M`. */
function tokensText(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n < 10_000_000 ? 1 : 0)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

/** How long, as line 2 ends: `40 s`, `7 min`, `2 h 5 min`. */
function durationText(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}

/** What a file call is about: the note's ID when the file is a note, else the
 *  file's name. A whole absolute path would fill the line before it said anything. */
function callSubject(words: string): string {
  const w = words.replace(/…$/, '').trim();
  if (!w || /\s/.test(w) || !w.includes('/')) return w;
  const base = w.split('/').pop() || w;
  const id = WK_NOTE_FILE.exec(base);
  return id ? id[1] : base;
}

/** A running call as line 2 says it: `Editing TASK-0703`, `Running pytest -q`.
 *  A command's leading `cd <dir> &&` is dropped: it says where, not what. */
function callText(call: WkCall): string {
  const what = call.tool === 'Bash'
    ? call.words.replace(/^cd\s+\S+\s*&&\s*/, '')
    : callSubject(call.words);
  const verb: Record<string, string> = {
    Edit: 'Editing', MultiEdit: 'Editing', NotebookEdit: 'Editing', Write: 'Writing',
    Read: 'Reading', Bash: 'Running', Grep: 'Searching for', Glob: 'Finding',
    WebFetch: 'Fetching', WebSearch: 'Searching the web for', Skill: 'Using',
  };
  if (call.tool === 'Task' || call.tool === 'Agent') return what ? `Starting an agent: ${what}` : 'Starting an agent';
  if (/^(TodoWrite|Task(Create|Update|List|Get))$/.test(call.tool)) return 'Updating its to-do list';
  const v = verb[call.tool];
  if (v) return what ? `${v} ${what}` : v.replace(/ (for|the web for)$/, '');
  return what ? `${call.tool}: ${what}` : call.tool;
}

/** Line 2 for any worker. */
function doingLine(
  opts: {
    held: WkHeld | null; done: boolean; ended?: string; running?: WkCall | null;
    state?: string | null; main: boolean; description?: string;
    /** An estimate is open, so a turn that is over left work running. */
    back?: boolean;
    /** The sidecar says a helper still works (TASK-0850). */
    helper?: boolean;
  },
  nowMs: number,
): { text: string; title: string; brief: string; held: boolean } {
  if (opts.held) {
    const text = `Waiting for your permission · ${opts.held.tool}`;
    return { text, title: `${text}. Answer it in the projects panel or the terminal.`, brief: 'waiting for your permission', held: true };
  }
  if (opts.done) {
    const ago = opts.ended ? nowMs - Date.parse(opts.ended) : 0;
    const text = ago < 60_000 ? 'Done just now' : `Done ${durationText(ago)} ago`;
    return { text, title: text, brief: 'done', held: false };
  }
  if (opts.running) {
    const words = callText(opts.running);
    const text = `${words} · ${durationText(nowMs - Date.parse(opts.running.started))}`;
    // A command is too long for a project card; its words are on hover.
    const brief = opts.running.tool === 'Bash' ? 'running a command' : words.charAt(0).toLowerCase() + words.slice(1);
    return { text, title: `${opts.running.tool}: ${opts.running.words}`, brief, held: false };
  }
  if (opts.main) {
    // The turn is over and its estimate is still open: a helper or a command
    // runs on, so the card must not say it waits for you above the time
    // (TASK-0848).
    if ((opts.back || opts.helper) && (opts.state === 'idle' || opts.state === 'waiting')) {
      return { text: 'Working in the background', title: 'The turn is over, and a helper or a command still runs. You can type a prompt now.', brief: 'working in the background', held: false };
    }
    if (opts.state === 'idle') return { text: 'Waiting for your next prompt', title: 'The turn is over.', brief: 'ready for a prompt', held: false };
    if (opts.state === 'needs-input' || opts.state === 'waiting') {
      return { text: 'Waiting for you', title: 'The session asked you something in the terminal.', brief: 'waiting for you', held: false };
    }
    return { text: 'Thinking', title: 'Between calls.', brief: 'thinking', held: false };
  }
  const asked = opts.description || '';
  return { text: asked || 'Thinking', title: asked ? `Asked: ${asked}` : 'Between calls.', brief: 'thinking', held: false };
}

/** `14:40` on this computer's clock, and `Wed 02:10` on another day than
 *  `nowMs`. */
function wkClock(ms: number, nowMs: number): string {
  const at = new Date(ms);
  const time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
  if (at.toDateString() === new Date(nowMs).toDateString()) return time;
  return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][at.getDay()]} ${time}`;
}

/** `25 min`, `1 h 20 min`, `2 h`. */
function wkMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  return min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`;
}

/** The time left: to 5 minutes above 10, to the minute below, so the words do
 *  not change all the time. */
function wkLeft(ms: number): string {
  const min = ms / 60_000;
  return wkMinutes(min > 10 ? 5 * Math.round(min / 5) : Math.max(1, Math.round(min)));
}

/** Busy, or its turn is over and a helper works (TASK-0850). */
function wkAtWork(session: WkSession): boolean {
  return session.state === 'busy' || !!session.helper_running;
}

/** Where each part of the time bar sits (TASK-0855), from the same times as the
 *  words; null with no start time to measure from. Inside the soft end the time
 *  gone is drawn over the stripes, so what stays striped is still to come. */
function estimateBar(
  started: number, back: number, earliest: number, latest: number, nowMs: number,
): WkBar | null {
  if (![started, back, earliest, latest].every(Number.isFinite) || !(latest > started)) return null;
  const since = (ms: number): number => Math.max(0, ms - started);
  const now = since(nowMs);
  const end = since(latest);
  const width = Math.max(end, now);
  const part = (ms: number): number => Math.min(1, ms / width);
  const softStart = part(since(earliest));
  return {
    gone: part(Math.min(now, end)),
    softStart,
    softWidth: Math.max(0, part(end) - softStart),
    best: part(since(back)),
    over: part(Math.max(0, now - end)),
  };
}

/** What both cards say about when you are needed again: the table in
 *  TASK-0851, shown when the table in FEAT-0189, "When a time shows", allows
 *  a time. Null for nothing to say. `held` is this session's open permission
 *  prompts. A `waiting` session keeps its time: the turn is over and helpers
 *  still work, or the agent would have finished the estimate. */
function returnNotice(session: WkSession, held: WkHeld[], nowMs: number): WkBack | null {
  if (held.length || session.state === 'needs-input') return null;
  const e = session.estimate;
  const [back, earliest, latest, updated] = [e?.back, e?.earliest, e?.latest, e?.updated].map((t) => Date.parse(t ?? ''));
  // Times out of order say nothing that can be put in words.
  const usable = [back, earliest, latest, updated].every(Number.isFinite) && earliest <= back && back <= latest;
  const clock = (ms: number): string => wkClock(ms, nowMs);
  const started = Date.parse(session.prompt_started ?? '');
  if (e && usable && e.finished) {
    // The agent said it is done: during this turn that is the end of it. An
    // older one belongs to an earlier job.
    if (!(Date.parse(e.finished) < started - 1000)) return null;
  } else if (e && usable) {
    const range = `${clock(earliest)}–${clock(latest)}`;
    let line: string;
    let brief: string;
    if (nowMs > latest) {
      // Counted from the expected time, which the words name.
      brief = `${wkMinutes(Math.max(1, Math.floor((nowMs - back) / 60_000)))} over`;
      line = `${brief}, was ${clock(back)}`;
    } else if (nowMs >= back) {
      brief = 'any moment';
      line = `Any moment, by ${clock(latest)}`;
    } else {
      brief = `~${wkLeft(back - nowMs)}`;
      line = `Needs you in ${brief} · ${clock(back)} (${range})`;
    }
    const first = Date.parse(e.first ?? '');
    const moved = Number.isFinite(first) ? Math.round((back - first) / 60_000) : 0;
    if (Math.abs(moved) >= 5) line += ` · moved ${wkMinutes(Math.abs(moved))} ${moved > 0 ? 'later' : 'sooner'}`;
    const mayNeed = e.may_need || '';
    const title = [
      line,
      nowMs > latest ? `Expected between ${clock(earliest)} and ${clock(latest)}.` : '',
      mayNeed ? `May need you sooner: ${mayNeed}` : '',
      `Last revised ${clock(updated)}.`,
    ].filter(Boolean).join('\n');
    const bar = estimateBar(Date.parse(e.started ?? ''), back, earliest, latest, nowMs);
    return { line, brief, title, time: { back, earliest, latest, mayNeed }, bar };
  }
  const worked = Math.floor((nowMs - started) / 60_000);
  if (!session.live || !wkAtWork(session) || !(worked >= 5)) return null;
  const line = `Working for ${wkMinutes(worked)}, no time given`;
  return { line, brief: `for ${wkMinutes(worked)}`, title: `${line}\nSince ${clock(started)}.`, time: null, bar: null };
}

/** The agents that stopped, newest first. The sidecar serves each one until
 *  the next prompt and then drops it, so the cards keep no clock of their
 *  own (TASK-0707). */
function finishedAgents(session: WkSession | null | undefined): WkAgent[] {
  return [...(session?.agents_done ?? [])]
    .sort((a, b) => Date.parse(b.ended ?? '') - Date.parse(a.ended ?? ''));
}

/** The worker that comes next, as the sidecar names it (`next_worker`,
 *  TASK-0706). Its words are the sidecar's, so Deck says the same. */
interface WkNext {
  type: string; colour: string;
  on: { id: string; type: string; title: string; rel: string | null };
  does: string; waits_for: string | null; waits_on: string[]; text: string;
  /** The check text, when the next worker closes an issue once you have
   *  done its check (TASK-0809). */
  check?: string;
}
/** The dashed card after the others (DES-0017, plate 3). */
interface WkNextCard {
  key: 'next';
  name: string;
  colour: string;
  /** Line 2: what it will do and what it waits for. */
  text: string;
  title: string;
  /** The note it will work on. */
  rel: string | null;
  /** That note, for the context when the card is selected, as a worker
   *  card's `note` (TASK-0734). */
  note: { id: string; rel: string | null } | null;
}

/** The dashed card for the worker that comes next, or null when none is. */
function nextWorkerCard(next: WkNext | null | undefined): WkNextCard | null {
  if (!next || !next.text) return null;
  const name = next.type || 'agent';
  const waits = next.waits_for ? ` It waits until ${next.waits_for}.` : '';
  const check = next.check ? `\nThe check: ${next.check}` : '';
  return {
    key: 'next', name, colour: next.colour || WORKER_COLOUR_BY_KIND[name.toLowerCase()] || 'other-1',
    text: next.text,
    title: `${name} comes next and has not started. ${next.does}${next.on.title ? `: ${next.on.title}` : ''}.${waits}${check}`,
    rel: next.on.rel ?? null,
    note: next.on.id ? { id: next.on.id, rel: next.on.rel ?? null } : null,
  };
}

/** The line a card draws when its worker's note waits on your check:
 *  "ISS-0364 waits on your check", or '' (TASK-0809). */
function workerCheckLine(card: { on: string; check: string }): string {
  return card.on && card.check ? `${card.on} waits on your check` : '';
}

/** True when the sidecar answered but predates the tickets: its state carries
 *  no `now` at all (a current one sends `null` when there is nothing to
 *  name). The cards then say so instead of drawing workers with no notes. */
function workerCardsSidecarTooOld(snap: object | null | undefined): boolean {
  return !!snap && !('now' in snap);
}

/** Whole percentages of `values` that sum to 100: each rounded down, and
 *  the points left over given to the largest remainders. */
function wkPercentages(values: number[]): number[] {
  const total = values.reduce((s, v) => s + v, 0);
  if (!(total > 0)) return values.map(() => 0);
  const exact = values.map((v) => (100 * v) / total);
  const out = exact.map(Math.floor);
  let left = 100 - out.reduce((s, v) => s + v, 0);
  const order = exact.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) {
    if (left <= 0) break;
    out[i] += 1;
    left -= 1;
  }
  return out;
}

/** An estimate as the cards write one: `~$1.60`. */
function wkEstimate(usd: number): string {
  return `~$${(usd || 0).toFixed(2)}`;
}

/** The line under main's line 2 and its tooltip: how the session's estimated
 *  cost splits between the main session and its sub-agents. The line names
 *  each model family once, leaving out one that rounds to 0%; the tooltip
 *  names every model with its amount. Null with no split, or nothing spent. */
function workerShareLine(share: WkShare | null | undefined): { text: string; title: string } | null {
  if (!share || !share.main || !share.agents) return null;
  const mainCost = Math.max(0, share.main.cost_usd || 0);
  const agentRows = share.agents.by_model ?? [];
  const families: { name: string; cost: number }[] = [];
  for (const row of agentRows) {
    const name = (modelName(row.model) || 'other').split(' ')[0];
    const at = families.find((f) => f.name === name);
    if (at) at.cost += Math.max(0, row.cost_usd || 0);
    else families.push({ name, cost: Math.max(0, row.cost_usd || 0) });
  }
  families.sort((a, b) => b.cost - a.cost);
  const total = mainCost + families.reduce((s, f) => s + f.cost, 0);
  if (!(total > 0)) return null;
  const pcts = wkPercentages([mainCost, ...families.map((f) => f.cost)]);
  const count = share.agents.count || 0;
  let text: string;
  if (count === 0) {
    text = `main ${pcts[0]}% · no sub-agents`;
  } else {
    const parts = families.map((f, i) => ({ name: f.name, pct: pcts[i + 1] })).filter((p) => p.pct > 0);
    const named = parts.length ? ` (${parts.map((p) => `${p.name} ${p.pct}%`).join(', ')})` : '';
    text = `main ${pcts[0]}% · sub-agents ${100 - pcts[0]}%${named}`;
  }
  const label = (model: string | null): string => modelName(model) || 'an unnamed model';
  const mainRows = share.main.by_model ?? [];
  const mainModels = mainRows.length === 1
    ? ` (${label(mainRows[0].model)})`
    : mainRows.length > 1
      ? ` (${mainRows.map((r) => `${label(r.model)} ${wkEstimate(r.cost_usd)}`).join(', ')})`
      : '';
  const each = agentRows.length
    ? ` (${agentRows.map((r) => `${label(r.model)} ${wkEstimate(r.cost_usd)} in ${r.agents ?? 0}`).join(', ')})`
    : '';
  const agentsPart = count === 0
    ? 'No sub-agents so far.'
    : `${count} sub-agent${count === 1 ? '' : 's'}: ${wkEstimate(share.agents.cost_usd)}${each}.`;
  return {
    text,
    title: `The cockpit's estimate at list prices from the transcripts. The cost on this card is Claude Code's own figure and can differ. Main session: ${wkEstimate(mainCost)}${mainModels}. ${agentsPart}`,
  };
}

function agentCard(a: WkAgent, colour: string, done: boolean, held: WkHeld | null, nowMs: number): WkCard {
  const m = a.meters ?? null;
  const pct = m && typeof m.context_pct === 'number' ? m.context_pct : null;
  const model = modelName(m?.model);
  const tokens = m ? `${m.context_tokens.toLocaleString('en-US')} tokens of context${model ? ` on ${model}` : ''}` : '';
  const doing = doingLine({ held, done, ended: a.ended, running: a.running, main: false, description: a.description }, nowMs);
  const newest = newestTickets(a.tickets)[0];
  return {
    key: a.id, name: a.type || 'agent', colour, main: false, done,
    model,
    pct,
    ringTitle: !m ? 'No turn on disk yet, so no context reading.'
      : pct != null ? `${pct}% of the context window · ${tokens}`
        : `${tokens}. This model's context window is not known here, so no percentage.`,
    cost: m ? `~$${m.cost_usd.toFixed(2)}` : '',
    costTitle: "This agent's cost so far, estimated from its transcript's token counts and a price table that drifts.",
    cache: m?.cache ?? null,
    share: '', shareTitle: '', back: null,
    doing: doing.text, doingTitle: doing.title, brief: doing.brief, held: doing.held,
    squares: a.squares ?? [], on: a.on?.id ?? '', phase: a.on?.phase ?? '',
    onType: a.on?.type ?? '', onTitle: a.on?.title ?? '', onRel: a.on?.rel ?? null,
    check: a.on?.check ?? '',
    notes: noteRows(a.tickets),
    note: newest ? { id: newest.id, rel: newest.rel } : null,
  };
}

/** Every worker of a live session, one card each: main first, then each
 *  running agent in the order it started, then each agent that stopped
 *  since the last prompt, newest first. A session that is not live has none.
 *  `held` lists the permission prompts open in this workspace; `cache` is
 *  the session's own cache reading. */
function workerCards(
  session: WkSession | null | undefined,
  held: WkHeld[] = [],
  cache: object | null = null,
  nowMs: number = Date.now(),
): WkCard[] {
  if (!session || !session.live) return [];
  const running = [...(session.agents ?? [])].sort((a, b) => Date.parse(a.started) - Date.parse(b.started));
  const done = finishedAgents(session);
  const colours = workerColours(['main', ...running.map((a) => a.type || 'agent'), ...done.map((a) => a.type || 'agent')]);
  const mine = held.filter((h) => !h.session_id || !session.session_id || h.session_id === session.session_id);
  const heldFor = (agentId: string | null): WkHeld | null =>
    mine.find((h) => (agentId ? h.agent_id === agentId : !h.agent_id)) ?? null;

  const cost = session.cost ?? null;
  const pct = typeof cost?.used_percentage === 'number' ? Math.round(cost.used_percentage) : null;
  const model = modelName(session.model);
  const back = returnNotice(session, mine, nowMs);
  const doing = doingLine({ held: heldFor(null), done: false, running: session.running, state: session.state, main: true, back: !!back, helper: !!session.helper_running }, nowMs);
  const split = workerShareLine(session.share);
  const main: WkCard = {
    key: 'main', name: 'main', colour: 'main', main: true, done: false,
    model,
    pct,
    ringTitle: pct != null
      ? `${pct}% of the context window${cost?.context_window_size ? ` of ${tokensText(cost.context_window_size)} tokens` : ''}${model ? ` on ${model}` : ''}`
      : 'No context reading from the statusline yet.',
    cost: typeof cost?.total_cost_usd === 'number' ? `$${cost.total_cost_usd.toFixed(2)}` : '',
    costTitle: "The session's cost so far, as Claude Code's statusline reports it.",
    cache,
    share: split?.text ?? '', shareTitle: split?.title ?? '',
    back,
    doing: doing.text, doingTitle: doing.title, brief: doing.brief, held: doing.held,
    squares: session.squares ?? [], on: session.on?.id ?? '', phase: session.on?.phase ?? '',
    onType: session.on?.type ?? '', onTitle: session.on?.title ?? '', onRel: session.on?.rel ?? null,
    check: session.on?.check ?? '',
    notes: noteRows(session.tickets),
    note: null,
  };
  const colourOf = (a: WkAgent): string => colours.get((a.type || 'agent').toLowerCase()) ?? 'other-1';
  return [
    main,
    ...running.map((a) => agentCard(a, colourOf(a), false, heldFor(a.id), nowMs)),
    ...done.map((a) => agentCard(a, colourOf(a), true, null, nowMs)),
  ];
}

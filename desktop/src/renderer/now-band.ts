// The Now band above the cockpit's terminal (FEAT-0163 / TASK-0692).
//
// Line 1 is the trail of the item the main session works on now: phase ▸
// feature ▸ task, or phase ▸ issue, served by the sidecar as `now` on
// `/api/cockpit/state` (TASK-0691). Below it is one row per worker: the main
// session, and each agent it runs. A row names the tickets that worker read,
// wrote and created, as the sidecar records them (TASK-0690). An agent's row
// also names the call it runs now, because the terminal folds an agent's
// calls into one line. The main row does not: the terminal shows that call.
// Every row ends with that worker's context, cache and cost (TASK-0700).
//
// **The band works nothing out on the network.** This file only decides what
// each part says, which workers get a row, and in what order. `renderer.ts`
// lays it out.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

interface NbItem { id: string; title: string; status: string; type: string; rel: string | null }
interface NbNow {
  source: string;
  item: NbItem | null;
  parent: NbItem | null;
  phase: NbItem | null;
  is_focus: boolean;
  focus: NbItem | null;
  agents?: Record<string, { phases: NbItem[]; features: NbItem[] }>;
}
interface NbMark { first: string; last: string; count: number }
interface NbTicket {
  id: string; rel: string | null; first: string; last: string;
  title?: string; status?: string;
  read?: NbMark; write?: NbMark; create?: NbMark;
}
interface NbCall { tool: string; words: string; started: string }
/** An agent's context, cache and cost, read by the sidecar from the agent's
 *  own transcript (TASK-0700). `cache` is the shape `cacheBadge` reads. */
interface NbMeters {
  context_tokens: number;
  /** Only when the agent runs on the session's model, whose window is known. */
  context_pct?: number;
  cost_usd: number;
  model?: string | null;
  cache?: object | null;
}
interface NbAgent {
  id: string; type: string; description: string; started: string;
  running?: NbCall | null; tickets?: NbTicket[]; ended?: string;
  meters?: NbMeters;
}
interface NbSession {
  live: boolean;
  agent: string | null;
  tickets?: NbTicket[];
  agents?: NbAgent[];
  agents_done?: NbAgent[];
}

/** The most that happened to a ticket: a create outranks a write, a write a read. */
type NbHow = 'created' | 'wrote' | 'read';

interface NbGroup { how: NbHow; tickets: NbTicket[] }

interface NbRow {
  /** `main`, or the agent's id. */
  key: string;
  /** What kind of worker: the main session's agent name, or the agent's kind. */
  kind: string;
  main: boolean;
  done: boolean;
  /** The tickets, newest first, consecutive ones with the same verb together. */
  groups: NbGroup[];
  /** How many tickets the row leaves out. */
  more: number;
  /** The call an agent runs now in a few words; always '' on the main row. */
  call: string;
  /** `in PHASE-016`, when an agent's tickets are off the trail; else ''. */
  elsewhere: string;
  /** What the agent was asked, when it has no ticket yet. */
  description: string;
  /** An agent's context, cache and cost; null on the main row, whose
   *  meters come from the session, and for an agent with no transcript yet. */
  meters: NbMeters | null;
}

/** At most this many worker rows; a fifth worker turns the last into `+N more`. */
const NOW_BAND_MAX_ROWS = 4;
/** At most this many tickets named on one row. */
const NOW_BAND_MAX_TICKETS = 5;
/** How long a stopped agent's row stays, marked done. The sidecar keeps it
 *  as long (`AGENT_DONE_SECONDS`); the band also drops it on its own clock,
 *  because no event may arrive to redraw it. */
const NOW_BAND_DONE_MS = 60_000;

/** A running call in a few words: `Bash: pytest -q`, or the tool alone. A
 *  file tool's absolute path reads as the file's name, since the whole path
 *  would fill the row before it said anything. */
function runningText(call: NbCall | null | undefined): string {
  if (!call) return '';
  let words = call.words;
  if (words.startsWith('/') && !words.includes(' ')) words = words.replace(/…$/, '').split('/').pop() || words;
  return words ? `${call.tool}: ${words}` : call.tool;
}

/** The trail's steps, outermost first, without repeats, and the focus item
 *  when the Now item is not it. */
function nowTrailParts(now: NbNow | null | undefined): { crumbs: NbItem[]; focus: NbItem | null } {
  if (!now || !now.item) return { crumbs: [], focus: null };
  const crumbs: NbItem[] = [];
  for (const step of [now.phase, now.parent, now.item]) {
    if (step && step.id && !crumbs.some((c) => c.id === step.id)) crumbs.push(step);
  }
  return { crumbs, focus: now.is_focus ? null : now.focus ?? null };
}

/** A title narrower than this reads as noise; it gets no room instead. */
const NOW_TRAIL_MIN_TITLE = 60;

/** How wide each trail title may be, given the room left once every ID,
 *  status and separator is placed. The room is shared by weight, the item
 *  counting twice, and a title never gets more than it needs: what one leaves
 *  goes to the others. A title whose share would be under `min` gets none,
 *  the lightest first, so a tight trail keeps the item's title readable. */
function trailTitleWidths(room: number, wants: number[], weights: number[], min: number = NOW_TRAIL_MIN_TITLE): number[] {
  let open = wants.map((w, i) => i).filter((i) => wants[i] > 0);
  for (;;) {
    const widths = shareRoom(room, wants, weights, open);
    const small = open.filter((i) => widths[i] < Math.min(min, wants[i]));
    if (small.length === 0) return widths;
    // Drop the lightest of the too-small ones, the outermost first, and share again.
    const drop = small.reduce((a, b) => (weights[b] < weights[a] ? b : a));
    open = open.filter((i) => i !== drop);
  }
}

function shareRoom(room: number, wants: number[], weights: number[], among: number[]): number[] {
  const out = wants.map(() => 0);
  let left = Math.max(0, room);
  let open = [...among];
  while (left > 0.5 && open.length) {
    const total = open.reduce((s, i) => s + weights[i], 0);
    const share = left / total;
    const capped = open.filter((i) => wants[i] - out[i] <= share * weights[i]);
    if (capped.length === 0) {
      for (const i of open) out[i] += share * weights[i];
      break;
    }
    for (const i of capped) { left -= wants[i] - out[i]; out[i] = wants[i]; }
    open = open.filter((i) => !capped.includes(i));
  }
  return out.map((w) => Math.floor(w));
}

/** True when the sidecar answered but predates the band: its state carries
 *  no `now` at all (a current one sends `null` when there is nothing to
 *  name). The band then says so instead of drawing an empty line 1 and
 *  worker rows with no tickets. */
function nowBandSidecarTooOld(snap: object | null | undefined): boolean {
  return !!snap && !('now' in snap);
}

function ticketHow(t: NbTicket): NbHow {
  if (t.create) return 'created';
  if (t.write) return 'wrote';
  return 'read';
}

/** Newest first, then consecutive tickets with the same verb grouped. */
function ticketGroups(tickets: NbTicket[] | undefined, max: number): { groups: NbGroup[]; more: number } {
  const sorted = [...(tickets ?? [])].sort((a, b) => Date.parse(b.last) - Date.parse(a.last));
  const shown = sorted.slice(0, max);
  const groups: NbGroup[] = [];
  for (const t of shown) {
    const how = ticketHow(t);
    const last = groups[groups.length - 1];
    if (last && last.how === how) last.tickets.push(t);
    else groups.push({ how, tickets: [t] });
  }
  return { groups, more: sorted.length - shown.length };
}

/** `in PHASE-016`, or `in FEAT-0002` when only the feature differs. */
function elsewhereText(now: NbNow | null | undefined, agentId: string): string {
  const off = now?.agents?.[agentId];
  if (!off) return '';
  const ids = (off.phases.length ? off.phases : off.features).map((x) => x.id);
  return ids.length ? `in ${ids.join(', ')}` : '';
}

function agentRow(a: NbAgent, now: NbNow | null | undefined, done: boolean): NbRow {
  const { groups, more } = ticketGroups(a.tickets, NOW_BAND_MAX_TICKETS);
  return {
    key: a.id, kind: a.type || 'agent', main: false, done, groups, more,
    call: done ? '' : runningText(a.running),
    elsewhere: elsewhereText(now, a.id),
    description: a.description || '',
    meters: a.meters ?? null,
  };
}

/** A token count as the band writes it: `840`, `227k`, `1.2M`. */
function tokensText(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n < 10_000_000 ? 1 : 0)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

/** What an agent row's context and cost meters say. The context is a
 *  percentage when the sidecar could give one, else a token count; the cost
 *  is an estimate, so it carries a `~`. The cache state is `cacheBadge`'s. */
function agentMeterTexts(m: NbMeters | null | undefined): {
  ctx: string; ctxTitle: string; hot: boolean; cost: string; costTitle: string;
} | null {
  if (!m) return null;
  const tokens = `${m.context_tokens.toLocaleString('en-US')} tokens of context`;
  const model = m.model ? ` on ${m.model}` : '';
  const pct = typeof m.context_pct === 'number' ? m.context_pct : null;
  return {
    ctx: pct != null ? `ctx ${pct}%` : `ctx ${tokensText(m.context_tokens)}`,
    ctxTitle: pct != null ? `${tokens}${model}`
      : `${tokens}${model}. This model's context window is not known here, so no percentage.`,
    hot: pct != null && pct >= 80,
    cost: `~$${m.cost_usd.toFixed(2)}`,
    costTitle: "This agent's cost so far, estimated from its transcript's token counts and a price table that drifts.",
  };
}

/** The agents that stopped less than a minute ago, newest first. */
function recentlyDone(session: NbSession | null | undefined, nowMs: number): NbAgent[] {
  return (session?.agents_done ?? [])
    .filter((a) => a.ended && nowMs - Date.parse(a.ended) < NOW_BAND_DONE_MS)
    .sort((a, b) => Date.parse(b.ended!) - Date.parse(a.ended!));
}

/** Milliseconds until the next done row's minute is up, or null for none. */
function nextDoneExpiry(session: NbSession | null | undefined, nowMs: number): number | null {
  if (!session?.live) return null;
  const left = recentlyDone(session, nowMs)
    .map((a) => Date.parse(a.ended!) + NOW_BAND_DONE_MS - nowMs);
  return left.length ? Math.max(0, Math.min(...left)) : null;
}

/** The worker rows of a live session: the main session first, then each
 *  running agent in the order it started, then each agent that stopped in the
 *  last minute, newest first. A session that is not live has no worker rows.
 *  `rows` is what fits; `hidden` is how many workers the `+N more` row stands
 *  for; `all` is every worker, for the ▾ panel. */
function workerRows(
  session: NbSession | null | undefined, now: NbNow | null | undefined,
  max: number = NOW_BAND_MAX_ROWS, nowMs: number = Date.now(),
): { rows: NbRow[]; hidden: number; all: NbRow[] } {
  if (!session || !session.live) return { rows: [], hidden: 0, all: [] };
  const main = ticketGroups(session.tickets, NOW_BAND_MAX_TICKETS);
  const all: NbRow[] = [{
    key: 'main', kind: session.agent || 'claude', main: true, done: false,
    groups: main.groups, more: main.more, call: '', elsewhere: '', description: '',
    meters: null,
  }];
  for (const a of session.agents ?? []) all.push(agentRow(a, now, false));
  for (const a of recentlyDone(session, nowMs)) all.push(agentRow(a, now, true));
  if (all.length <= max) return { rows: all, hidden: 0, all };
  return { rows: all.slice(0, max - 1), hidden: all.length - (max - 1), all };
}

/** A ticket's tooltip: its title, and every read, write and create with counts. */
function ticketTitle(t: NbTicket): string {
  const done: string[] = [];
  if (t.create) done.push('created');
  if (t.write) done.push(`written ${t.write.count}×`);
  if (t.read) done.push(`read ${t.read.count}×`);
  const head = t.title ? `${t.id} ${t.title}` : t.id;
  return `${head}${t.status ? ` (${t.status})` : ''} — ${done.join(', ')}`;
}

// The overview's phase list, at the top of the left pane (FEAT-0168 /
// TASK-0709, DES-0017 plate 1).
//
// Each active phase takes two lines:
//
// 1. its ID in the phase colour, its title, and a dot for each worker on it;
// 2. a progress bar and the percentage of its items done.
//
// A phase with one or two items left adds "1 item left · close out", and an
// active phase with every item resolved says "close out" (FEAT-0168,
// decision 4). Planned and Completed follow as two folded lines with a count.
//
// What waits on you sits under its phase (FEAT-0165 / TASK-0698): one row
// per item, its verb in red, its ID in its type's colour and its title. The
// rows are the obligations payload's `items` (TASK-0697), placed by their
// `group`. A counted item sits under its active phase, or on the "No phase"
// line after the active phases. An item resting because its phases are all
// planned sits under its planned phase, in grey, and the folded Planned line
// says how many: "3 waiting, not counted". An item ADR-0028 rests is not
// drawn here; each page's Quiet group lists it.
//
// The review ledger's open entries, the proposals and questions agents leave
// for a person, are one row on the No phase line: "Review · 2 agent requests",
// which opens the review page (TASK-0719).
//
// A worker is on a phase when the note it works on now belongs to it
// (FEAT-0168, decision 2). The sidecar names that phase as `on.phase`, and
// `workerCards` carries it on each card as `phase`, with the worker's colour.
//
// **This file works nothing out on the network** and decides no status: the
// caller passes the test for a closed phase, so the vocabulary stays the
// sidecar's (ISS-0023). `renderer.ts` fetches and lays out.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

/** A phase as the stats payload serves it, the fields this list reads. */
interface PlPhase {
  key: string; title: string; status: string | null; rel?: string | null;
  tasks: { done: number; in_progress: number; backlog: number };
}
/** A worker as its card names it. */
interface PlWorker { name: string; colour: string; done: boolean; phase: string }
interface PlDot { name: string; colour: string }
interface PlRow {
  id: string; title: string; rel: string | null;
  /** Items done, out of `total`, as a whole percentage. */
  pct: number; total: number;
  /** Items not yet resolved. */
  left: number;
  /** "1 item left · close out", "close out", or '' (active phases only). */
  hint: string;
  dots: PlDot[];
  /** What waits on you in this phase; grey under a planned phase. */
  waiting: PlWait[];
}
interface PlModel {
  active: PlRow[]; planned: PlRow[]; completed: PlRow[];
  /** Counted items with no active phase to sit under: the "No phase" line. */
  noPhase: PlWait[];
  /** Items resting under a planned phase, for "N waiting, not counted". */
  plannedWaiting: number;
}
/** An item as the obligations payload serves it, the fields this list reads. */
interface PlItem {
  id: string; title: string; rel?: string; url?: string; type: string; verb: string;
  group?: string; counted?: boolean; reason?: string;
}
/** One waiting row: what the person does, and where clicking takes them. */
interface PlWait { id: string; title: string; type: string; verb: string; target: string; resting: boolean }

/** A phase with this many items left, or fewer, is nearly done (FEAT-0168,
 *  decision 4). */
const PHASE_NEARLY_DONE = 2;

/** What an active phase's row adds under its bar. */
function phaseHint(left: number, total: number): string {
  if (total === 0) return '';
  if (left === 0) return 'close out';
  if (left <= PHASE_NEARLY_DONE) return `${left} item${left === 1 ? '' : 's'} left · close out`;
  return '';
}

/** The reason the sidecar gives an item resting for its phase (ADR-0044). */
const PHASE_REST_REASON = 'waiting for a later phase';
/** The kind of an open review-ledger entry (TASK-0719). The sidecar serves
 *  one row per entry, so the badge counts each; the list draws them as one. */
const AGENT_REQUEST_KIND = 'agent request';

/** The one row for the open agent requests: "Review · 2 agent requests". */
function agentRequestsRow(n: number): PlWait {
  return {
    id: '', title: `${n} agent request${n === 1 ? '' : 's'}`, type: AGENT_REQUEST_KIND,
    verb: 'Review', target: '~review', resting: false,
  };
}

function waitRow(it: PlItem, resting: boolean): PlWait {
  return {
    id: it.id, title: it.title || it.id, type: it.type, verb: it.verb,
    // A standing document carries its own route; every other item opens
    // its note.
    target: it.rel || it.url || '', resting,
  };
}

/** The phase list's rows, in the stats payload's order (`order:`).
 *
 *  Active is a phase whose status says someone is in it; Completed is one the
 *  caller's `isClosed` calls closed; every other phase, planned, deferred or
 *  with a status nobody declared, is Planned. A phase is placed by its status
 *  alone: an active phase with every item done stays active and says
 *  "close out", because closing it is a person's act. A finished worker gets
 *  no dot. */
function phaseListModel(
  phases: readonly PlPhase[] | null | undefined,
  workers: readonly PlWorker[] | null | undefined,
  isClosed: (status: string | null) => boolean,
  items: readonly PlItem[] | null | undefined = [],
): PlModel {
  const out: PlModel = { active: [], planned: [], completed: [], noPhase: [], plannedWaiting: 0 };
  for (const p of phases ?? []) {
    if (!/^PHASE-/i.test(p.key)) continue;
    const t = p.tasks;
    const total = t.done + t.in_progress + t.backlog;
    const left = t.in_progress + t.backlog;
    const row: PlRow = {
      id: p.key, title: p.title, rel: p.rel ?? null,
      pct: total > 0 ? Math.round((t.done / total) * 100) : 0,
      total, left, hint: '',
      dots: (workers ?? []).filter((w) => !w.done && w.phase === p.key)
        .map((w) => ({ name: w.name, colour: w.colour })),
      waiting: [],
    };
    if (isClosed(p.status)) out.completed.push(row);
    else if (phaseIsActiveStatus(p.status)) out.active.push({ ...row, hint: phaseHint(left, total) });
    else out.planned.push(row);
  }
  const active = new Map(out.active.map((r) => [r.id, r]));
  const planned = new Map(out.planned.map((r) => [r.id, r]));
  let requests = 0;
  for (const it of items ?? []) {
    if (it.counted && it.type === AGENT_REQUEST_KIND) {
      requests += 1;
    } else if (it.counted) {
      // A counted item's group is an active phase or `none`; one whose
      // phase this list does not show still counts, so it goes to No phase.
      const home = active.get(it.group ?? '');
      if (home) home.waiting.push(waitRow(it, false));
      else out.noPhase.push(waitRow(it, false));
    } else if (it.reason === PHASE_REST_REASON) {
      const home = planned.get(it.group ?? '');
      if (home) { home.waiting.push(waitRow(it, true)); out.plannedWaiting += 1; }
    }
  }
  // Agents' requests have no phase: one row, last on the No phase line.
  if (requests > 0) out.noPhase.push(agentRequestsRow(requests));
  return out;
}

/** The Planned line's note: "3 waiting, not counted", or '' for none. */
function plannedWaitingText(n: number): string {
  return n > 0 ? `${n} waiting, not counted` : '';
}

/** A string that changes when any waiting row changes, so the pane is
 *  redrawn when the obligations do and not on every badge refresh. */
function phaseItemsKey(items: readonly PlItem[] | null | undefined): string {
  return (items ?? []).map((it) => `${it.id}:${it.group ?? ''}:${it.counted ? 1 : 0}:${it.verb}:${it.title}`).join('|');
}

/** What a worker dot says on hover: "main is on PHASE-045". */
function phaseDotTitle(dot: PlDot, phaseId: string): string {
  return `${dot.name} is on ${phaseId}`;
}

/** A string that changes when any phase's dots change, so the pane is
 *  redrawn when a worker moves and not on every clock tick. */
function phaseDotsKey(workers: readonly PlWorker[] | null | undefined): string {
  return (workers ?? []).filter((w) => !w.done && w.phase)
    .map((w) => `${w.name}:${w.colour}:${w.phase}`).join('|');
}

// ----- The overview is the queue (FEAT-0177) --------------------------------
//
// Selecting a row puts its card in the bar above the terminal, and answering
// it brings Edwin back here with the row gone and the next one selected
// (`overview-queue.ts`). The list's half of that state lives here, because
// this file's drawing reads it: which row is selected, and which rows were
// answered from the bar in this window. An answered row leaves the list at
// once, before the sidecar's next count arrives.
//
// The answered rows are kept per project, because projects share IDs: two
// fleet repos each have a FEAT-0001, and answering one must not hide the
// other (TASK-0791). Each entry carries the number of the answer that hid
// it. The next overview payload fetched after that answer settles it: the
// entry goes, and a row the sidecar still lists comes back, because the
// answer did not decide it.

const phaseListQueue = {
  selected: '',
  /** Project → row ID → the answer's number (`tick`) that hid it. */
  answered: new Map<string, Map<string, number>>(),
  /** Counts the answers, so a payload fetched before one cannot settle it. */
  tick: 0,
};

/** Take an answered row off project `ws`'s list until the next payload. */
function phaseListHide(ws: string, id: string): void {
  phaseListQueue.tick += 1;
  const own = phaseListQueue.answered.get(ws) ?? new Map<string, number>();
  own.set(id, phaseListQueue.tick);
  phaseListQueue.answered.set(ws, own);
}

/** The rows project `ws` hides now, for tests and the sitting's count. */
function phaseListHidden(ws: string): string[] {
  return Array.from(phaseListQueue.answered.get(ws)?.keys() ?? []);
}

/** A payload for project `ws`, fetched when `tick` was `since`, has arrived:
 *  each row hidden by an answer before then is settled by it. True when any
 *  was, so the list is drawn again. */
function phaseListSettle(ws: string, since: number): boolean {
  const own = phaseListQueue.answered.get(ws);
  if (!own) return false;
  const before = own.size;
  for (const [id, at] of own) if (at <= since) own.delete(id);
  if (!own.size) phaseListQueue.answered.delete(ws);
  return own.size !== before;
}

/** Project `ws`'s rows still to draw: every row but the ones answered from
 *  the bar. */
function phaseListVisible<T extends { id?: string }>(items: readonly T[] | null | undefined, ws: string): T[] {
  const own = phaseListQueue.answered.get(ws);
  return (items ?? []).filter((it) => !own?.has(it.id ?? ''));
}

/** How many rows a sitting would step through: the counted rows left. */
function phaseSitCount(items: readonly PlItem[] | null | undefined, ws: string): number {
  return phaseListVisible(items, ws).filter((it) => it.counted).length;
}

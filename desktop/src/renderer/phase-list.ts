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
}
interface PlModel { active: PlRow[]; planned: PlRow[]; completed: PlRow[] }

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
): PlModel {
  const out: PlModel = { active: [], planned: [], completed: [] };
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
    };
    if (isClosed(p.status)) out.completed.push(row);
    else if (phaseIsActiveStatus(p.status)) out.active.push({ ...row, hint: phaseHint(left, total) });
    else out.planned.push(row);
  }
  return out;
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

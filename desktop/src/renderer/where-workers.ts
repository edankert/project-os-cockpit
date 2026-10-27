// The overview's second section, Where the workers are (FEAT-0168 /
// TASK-0711, DES-0017 plate 1).
//
// One row per phase a worker is on: the phase's ID and title, one square per
// item filled by its status (the overview's square, DES-0004), and its items
// done out of all. Each worker's ring sits on the square of the note it is on,
// so the row says how far the phase has got and who is where. A phase clicked
// in the left pane adds its row, and a second click takes it away again
// unless a worker is on it.
//
// A project with no phase notes still has a row: the squares of the workers'
// own features, with no phase named (FEAT-0168, criterion 10).
//
// **This file works nothing out on the network.** `renderer.ts` lays out.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

/** A phase as the stats payload serves it, the fields this section reads. */
interface WwPhase {
  key: string; title: string; status: string | null; rel?: string | null;
  tasks: { done: number; in_progress: number; backlog: number };
  features: Array<WkSquare & { children: WkSquare[] }>;
  loose: WkSquare[];
}
/** A worker as its card names it. */
interface WwWorker { name: string; colour: string; done: boolean; phase: string; on: string; squares: WkSquare[] }
interface WwSquare {
  item: WkSquare;
  feature: boolean;
  /** The workers on this note, first one ringed. */
  rings: Array<{ name: string; colour: string }>;
}
interface WwRow {
  /** The phase's ID, or '' for the no-phase row. */
  id: string; title: string; rel: string | null;
  done: number; total: number;
  squares: WwSquare[];
  /** A worker is on this phase, so a click in the left pane cannot remove it. */
  held: boolean;
}

function wwSquares(items: Array<{ item: WkSquare; feature: boolean }>, workers: readonly WwWorker[]): WwSquare[] {
  return items.map(({ item, feature }) => ({
    item, feature,
    rings: item.id ? workers.filter((w) => w.on === item.id).map((w) => ({ name: w.name, colour: w.colour })) : [],
  }));
}

/** The rows, in the payload's order: every phase a worker is on, and every
 *  phase in `shown`. A finished worker is on nothing. */
function whereRows(
  phases: readonly WwPhase[] | null | undefined,
  workers: readonly WwWorker[] | null | undefined,
  shown: ReadonlySet<string>,
): WwRow[] {
  const live = (workers ?? []).filter((w) => !w.done && w.on);
  const real = (phases ?? []).filter((p) => /^PHASE-/i.test(p.key));
  if (real.length === 0) {
    // No phases: the workers' own squares, each note once.
    const seen = new Set<string>();
    const items: Array<{ item: WkSquare; feature: boolean }> = [];
    for (const w of live) {
      for (const sq of w.squares) {
        const k = sq.id || `${sq.type}:${sq.title}`;
        if (seen.has(k)) continue;
        seen.add(k);
        items.push({ item: sq, feature: sq.type === 'feature' });
      }
    }
    if (items.length === 0) return [];
    return [{
      id: '', title: '', rel: null,
      done: items.filter((i) => i.item.bucket === 'done').length, total: items.length,
      squares: wwSquares(items, live), held: true,
    }];
  }
  const out: WwRow[] = [];
  for (const p of real) {
    const held = live.some((w) => w.phase === p.key);
    if (!held && !shown.has(p.key)) continue;
    const items: Array<{ item: WkSquare; feature: boolean }> = [];
    for (const f of p.features) {
      items.push({ item: f, feature: true });
      for (const c of f.children) items.push({ item: c, feature: false });
    }
    for (const l of p.loose) items.push({ item: l, feature: false });
    const t = p.tasks;
    out.push({
      id: p.key, title: p.title, rel: p.rel ?? null,
      done: t.done, total: t.done + t.in_progress + t.backlog,
      squares: wwSquares(items, live), held,
    });
  }
  return out;
}

/** What the heading's hint and the empty section say. A project with no phase
 *  notes has no phase to click and no phase for a worker to be on. */
function whereTexts(phases: readonly WwPhase[] | null | undefined): { hint: string; none: string } {
  return (phases ?? []).some((p) => /^PHASE-/i.test(p.key))
    ? { hint: 'the phases a worker is on · click a phase on the left to add it', none: 'No worker is on a phase.' }
    : { hint: "the workers' notes · this project has no phases", none: 'No worker is on a note.' };
}

/** What a click on a phase in the left pane does to the shown set: adds it,
 *  or takes it away unless a worker is on it. Returns the new set. */
function toggleShownPhase(shown: ReadonlySet<string>, id: string, workerOnIt: boolean): Set<string> {
  const next = new Set(shown);
  if (next.has(id) && !workerOnIt) next.delete(id);
  else next.add(id);
  return next;
}

/** What a ringed square says on hover: "main is on this note". */
function whereRingTitle(rings: ReadonlyArray<{ name: string }>): string {
  return rings.map((r) => `${r.name} is on this note`).join('\n');
}

/** A string that changes when any row would draw differently. */
function whereKey(rows: readonly WwRow[]): string {
  return rows.map((r) => [
    r.id, r.done, r.total,
    r.squares.map((s) => `${s.item.id ?? ''}:${s.item.bucket}:${s.item.state ?? ''}:${s.rings.map((g) => g.colour).join('+')}`).join(','),
  ].join('|')).join('#');
}

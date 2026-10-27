// What a project card says about its project (FEAT-0169 / TASK-0714,
// DES-0017 plate 1): a dot per worker, the workers' total cost, a one-line
// summary of the workers, and the health line.
//
// Built from one fleet-health row, which the shell already sends every
// window: the git counts the fleet pass takes for every workspace, and the
// facts the project's own sidecar knows (`facts`, from `ipc/project-facts.ts`).
// The workers come from `workerCards`, the function the right pane's cards
// come from, so a worker's colour and cost are worked out once.
//
// **An unknown is left out, never drawn as 0.** A project whose sidecar is
// not running has no CI, test or session facts, and its health line says only
// what git said.
//
// TASK-0715 draws the card. Declares no imports and no exports: `renderer.ts`
// is loaded as a plain <script>, so this is loaded the same way, before it,
// and these are globals.

interface PhFact { state: string; mark: string; text: string; bad: boolean; url?: string }
interface PhFacts {
  live: boolean;
  ci: PhFact | null;
  tests: PhFact | null;
  sidecarStale: boolean | null;
  session: WkSession | null;
  sessionKnown: boolean;
}
/** The fields of a fleet-health row this reads. */
interface PhRow {
  ahead?: number | null;
  remoteKind?: 'backup' | 'deploy' | 'none';
  dirty?: number;
  facts?: PhFacts;
}
/** One part of the health line. `kind` names it for the card's styles. */
interface PhPart { kind: 'ci' | 'tests' | 'dirty' | 'ahead' | 'restart'; mark: string; text: string; bad: boolean; url?: string }
interface ProjectHealth {
  /** The workers still at work, main first, each with its colour slot. */
  workers: Array<{ name: string; colour: string }>;
  /** "$47.25", the workers' total; '' when no cost is known. */
  cost: string;
  /** "3 workers · planner waiting for your permission"; '' with no workers,
   *  so the card says the agent's state instead. */
  summary: string;
  /** The worker a held permission prompt names, or ''. */
  heldBy: string;
  health: PhPart[];
  /** The latest CI run failed: the card's red left edge. */
  ciFailed: boolean;
}

function phPlural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The card's values for one project. `held` is that project's open
 *  permission prompts, as the right pane passes them to `workerCards`. */
function projectHealth(
  row: PhRow | null | undefined,
  held: WkHeld[] = [],
  nowMs: number = Date.now(),
): ProjectHealth {
  const facts = row?.facts ?? null;
  const cards = facts?.session ? workerCards(facts.session, held, null, nowMs) : [];
  const working = cards.filter((c) => !c.done);

  // The cost is main's statusline reading plus each agent's estimate, the
  // numbers the worker cards print, finished agents included.
  const session = facts?.session ?? null;
  const parts: number[] = [];
  const mainCost = session?.cost?.total_cost_usd;
  if (typeof mainCost === 'number') parts.push(mainCost);
  for (const a of [...(session?.agents ?? []), ...(session?.agents_done ?? [])]) {
    if (typeof a.meters?.cost_usd === 'number') parts.push(a.meters.cost_usd);
  }
  const cost = parts.length ? `$${parts.reduce((s, n) => s + n, 0).toFixed(2)}` : '';

  // One worker is named with what it is doing; several are counted, and the
  // one a permission prompt holds is named, or else main's line follows.
  const heldCard = working.find((c) => c.held) ?? null;
  let summary = '';
  if (working.length === 1) {
    const w = working[0];
    const doing = w.held ? 'waiting for your permission' : w.doing;
    summary = doing ? `${w.name} · ${doing}` : w.name;
  } else if (working.length > 1) {
    const lead = heldCard ? `${heldCard.name} waiting for your permission` : working[0].doing;
    summary = `${phPlural(working.length, 'worker', 'workers')}${lead ? ` · ${lead}` : ''}`;
  }

  const health: PhPart[] = [];
  if (facts?.ci) health.push({ kind: 'ci', mark: facts.ci.mark, text: facts.ci.text, bad: facts.ci.bad, ...(facts.ci.url ? { url: facts.ci.url } : {}) });
  if (facts?.tests) health.push({ kind: 'tests', mark: facts.tests.mark, text: facts.tests.text, bad: facts.tests.bad });
  if (typeof row?.dirty === 'number' && row.dirty > 0) {
    health.push({ kind: 'dirty', mark: '', text: `${row.dirty} not committed`, bad: false });
  }
  if (typeof row?.ahead === 'number' && row.ahead > 0) {
    health.push({ kind: 'ahead', mark: '', text: `${row.ahead} not ${row.remoteKind === 'deploy' ? 'deployed' : 'pushed'}`, bad: false });
  }
  if (facts?.sidecarStale === true) {
    health.push({ kind: 'restart', mark: '↻', text: 'restart to update', bad: false });
  }

  return {
    workers: working.map((c) => ({ name: c.name, colour: c.colour })),
    cost,
    summary,
    heldBy: heldCard?.name ?? '',
    health,
    ciFailed: facts?.ci?.state === 'failed',
  };
}

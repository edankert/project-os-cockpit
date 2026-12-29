// What a project card says about its project (FEAT-0169 / TASK-0714,
// DES-0017 plate 1): the workers' total cost, each worker in a few words with
// its colour, and the health line in a card's short words (TASK-0737).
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

interface PhFact { state: string; glyph: string; text: string; bad: boolean; url?: string }
interface PhFacts {
  live: boolean;
  ci: PhFact | null;
  tests: PhFact | null;
  sidecarStale: boolean | null;
  /** The open issues that wait on your check (TASK-0810); null or absent
   *  when unknown. */
  checks?: { total: number; ids: string[]; text: string } | null;
  session: WkSession | null;
  sessionKnown: boolean;
  /** When the facts were read, ms since the epoch. */
  readAt?: number;
}
/** The fields of a fleet-health row this reads. */
interface PhRow {
  ahead?: number | null;
  remoteKind?: 'backup' | 'deploy' | 'none';
  dirty?: number;
  facts?: PhFacts;
}
/** One part of the health line. `kind` names it for the card's styles and
 *  decides the page a click opens; `title` is the long form, on hover. */
interface PhPart { kind: 'ci' | 'tests' | 'checks' | 'dirty' | 'ahead' | 'restart'; glyph: string; text: string; bad: boolean; title: string; url?: string }
/** A worker on line 2: its colour, a few words, and what a click selects. */
interface PhWorker {
  key: string; name: string; colour: string; main: boolean;
  /** `editing renderer.ts`; the worker card's own line on hover. */
  brief: string; title: string;
  note: { id: string; rel: string | null } | null;
}
interface ProjectHealth {
  /** The workers still at work, main first, each with its colour slot. */
  workers: PhWorker[];
  /** "$47.25", the workers' total; '' when no cost is known. */
  cost: string;
  /** When you are needed again, beside main's activity; null for none, and
   *  for a session kept from the last reading (TASK-0848). */
  back: WkBack | null;
  /** The session is busy or a helper works, and nothing holds it: what the
   *  free line counts (TASK-0852). */
  atWork: boolean;
  /** The session a click on the cost opens; '' with none. */
  sessionId: string;
  /** "seen 25 min ago" for a session kept from the last reading, with no
   *  sidecar to say it still runs (TASK-0729); '' otherwise. */
  seen: string;
  /** The worker a held permission prompt names, or ''. */
  heldBy: string;
  health: PhPart[];
  /** The latest CI run failed, which earns the project a card. */
  ciFailed: boolean;
}

// The git words are the card's own since TASK-0418, moved here from
// renderer.ts so the health line says them once (TASK-0715).

/** How a project's unpublished work reads, on a card (TASK-0418).
 *
 *  Written once because it was briefly written twice, and the two disagreed:
 *  `your-applications.com` carried the headline *"34 commits not pushed"* over
 *  the line *"34 commits not deployed"* — the same fact, contradicting itself,
 *  on one card. The remote kind decides the verb and nothing else may.
 */
function publicationText(
  ahead: number | null, remoteKind: 'backup' | 'deploy' | 'none',
): string {
  if (remoteKind === 'none') return '';
  // An unknown count keeps its own sentence, in History's words, because it is
  // the same fact on a second surface (TASK-0421). Before this it was coerced
  // to `0` by the caller and the whole card was dropped — the count nobody
  // could take rendering exactly like nothing owed, which is the one reading
  // ADR-0027's fourth admission test forbids.
  if (ahead === null) return 'No upstream set — nothing can say what is unpublished';
  if (ahead <= 0) return '';
  const plural = ahead === 1 ? '' : 's';
  return remoteKind === 'deploy'
    ? `${ahead} commit${plural} not deployed`
    : `${ahead} commit${plural} not pushed`;
}

/** Work in flight, for the card's git line (TASK-0418).
 *
 *  Scoped to the record — `docs/` and `SNAPSHOT.yaml` — because History's
 *  uncommitted band counts exactly that, and two numbers behind one word on
 *  two surfaces describing one project is the defect this feature keeps
 *  finding. The wording follows that band's too: *not committed*.
 */
function uncommittedText(dirty: number): string {
  if (dirty <= 0) return '';
  return `${dirty} not committed`;
}

/** CI on a card: "CI", "CI · 2 d" for a failed run, "CI running". The
 *  workflows a failed run names are on hover, and on the Tests page. */
function ciShort(ci: PhFact): string {
  if (ci.state === 'failed') {
    const age = / · ([^·]+)$/.exec(ci.text);
    return age ? `CI · ${age[1]}` : 'CI';
  }
  if (ci.state === 'running') return 'CI running';
  return 'CI';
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

  const heldCard = working.find((c) => c.held) ?? null;
  // A session kept from the last reading, with no sidecar to say it is still
  // running, says when it was seen (TASK-0729).
  const seen = working.length && facts && !facts.live && typeof facts.readAt === 'number'
    ? lastSeenText(facts.readAt, nowMs).replace(/^last /, '') : '';

  // The health line keeps to one line on a 239 px card (TASK-0737): each part
  // in short words, the long form on hover.
  const health: PhPart[] = [];
  const ci = facts?.ci;
  if (ci) {
    health.push({
      kind: 'ci', glyph: ci.glyph, text: ciShort(ci), bad: ci.bad,
      title: `${ci.text}${ci.url ? ` · ${ci.url}` : ''}. Opens the Tests page.`,
      ...(ci.url ? { url: ci.url } : {}),
    });
  }
  if (facts?.tests) {
    health.push({ kind: 'tests', glyph: facts.tests.glyph, text: facts.tests.text, bad: facts.tests.bad, title: `The latest test run: ${facts.tests.text}. Opens the Tests page.` });
  }
  // The open issues that wait on your check, after CI and tests: "2 checks
  // for you", the IDs on hover (TASK-0810). Unknown or none says nothing.
  const checks = facts?.checks;
  if (checks && checks.total > 0 && checks.text) {
    const ids = checks.ids.join(', ');
    const verb = checks.total === 1 ? 'waits' : 'wait';
    health.push({
      kind: 'checks', glyph: '', text: checks.text, bad: false,
      title: `${ids || checks.text} ${verb} on your check by hand. Opens the overview.`,
    });
  }
  // Git in the card's own words: work in flight, then work not sent, the
  // order History draws them. A row with no git reading yet (`ahead`
  // absent) makes no claim; a reading with no upstream (`ahead: null`) says
  // so, because nothing else on screen will.
  const flight = uncommittedText(typeof row?.dirty === 'number' ? row.dirty : 0);
  if (flight) health.push({ kind: 'dirty', glyph: '', text: flight, bad: false, title: `${flight} in the record. Opens History.` });
  if (row && row.ahead !== undefined) {
    const unsent = publicationText(row.ahead, row.remoteKind ?? 'none');
    // "112 not pushed": the verb is still the remote kind's, and only the
    // noun is dropped. History says the whole sentence.
    const short = row.ahead === null ? 'no upstream' : unsent.replace(/ commits? /, ' ');
    if (unsent) health.push({ kind: 'ahead', glyph: '', text: short, bad: false, title: `${unsent}. Opens History.` });
  }
  if (facts?.sidecarStale === true) {
    health.push({ kind: 'restart', glyph: '↻', text: 'restart', bad: false, title: "This project's sidecar runs older code than is on disk. Restart the cockpit to update it." });
  }

  return {
    workers: working.map((c) => ({
      key: c.key, name: c.name, colour: c.colour, main: c.main,
      brief: c.brief, title: `${c.name}: ${c.doingTitle}`, note: c.note,
    })),
    cost,
    back: facts?.live ? working.find((c) => c.main)?.back ?? null : null,
    atWork: !!(facts?.live && session?.live && wkAtWork(session) && session.state !== 'needs-input' && !heldCard),
    sessionId: session?.session_id ?? '',
    seen,
    heldBy: heldCard?.name ?? '',
    health,
    ciFailed: facts?.ci?.state === 'failed',
  };
}

/** Whether a project earns a card for its workers or its CI, when nothing
 *  else has given it one: a worker at work, or a failed CI run. */
function projectEarnsCard(h: ProjectHealth): boolean {
  return h.workers.length > 0 || h.ciFailed;
}

/** One project as the free line reads it. */
interface PhFreeRow {
  wsId: string; name: string;
  /** Something of this project waits on you, by the panel's own test. */
  waits: boolean;
  back: WkBack | null;
  atWork: boolean;
}
/** The line above the projects (TASK-0852): `head`, the next project's
 *  `name`, `tail`, and `more`, apart so that a long name is cut before a time
 *  is. `wsId` is the project a click opens, or ''. */
interface PhFree { head: string; name: string; tail: string; more: string; title: string; wsId: string }

/** How long you are free, or null when nothing works. */
function freeLine(rows: PhFreeRow[], nowMs: number): PhFree | null {
  const timed = rows.filter((r) => r.back?.time);
  const free = rows.filter((r) => !r.waits);
  // A project past its range comes first, then the earliest expected time.
  const late = (r: PhFreeRow): number => (nowMs > r.back!.time!.latest ? 0 : 1);
  const next = free.filter((r) => r.back?.time)
    .sort((a, b) => late(a) - late(b) || a.back!.time!.back - b.back!.time!.back)[0];
  const untimed = free.filter((r) => r.atWork && !r.back?.time).length;
  if (!next && !untimed) return null;
  const waiting = rows.length - free.length;
  const waits = waiting ? `${waiting} ${waiting === 1 ? 'waits' : 'wait'} for you` : '';
  const noTime = untimed ? `${untimed} working with no time given` : '';
  const title = timed.map((r) => {
    const t = r.back!.time!;
    const range = nowMs > t.latest ? ` (${wkClock(t.earliest, nowMs)}–${wkClock(t.latest, nowMs)})` : '';
    return [`${r.name}: ${r.back!.line}${range}`, t.mayNeed ? `  May need you sooner: ${t.mayNeed}` : '']
      .filter(Boolean).join('\n');
  }).join('\n');
  if (!next) return { head: [waits, noTime].filter(Boolean).join(' · '), name: '', tail: '', more: '', title, wsId: '' };
  const t = next.back!.time!;
  const out = { name: next.name, more: noTime ? ` · ${noTime}` : '', title, wsId: next.wsId };
  const over = nowMs > t.latest;
  const due = !over && nowMs >= t.back;
  const state = over ? `is ${next.back!.brief}` : 'needs you any moment';
  if (waits) {
    return { ...out, head: `${waits} · `, tail: over || due ? ` ${state}` : ` is next in ${next.back!.brief}` };
  }
  if (over || due) return { ...out, head: '', tail: ` ${state}` };
  return { ...out, head: `Free for ${next.back!.brief} · `, tail: ' is next' };
}

/** What a card draws of the estimate, for the renderer to tell when a redraw
 *  is due: a new reading, or the clock passing the latest time. Kept out of
 *  `projectHealthKey` and `projectChangeKey`: a new time neither brings a
 *  dismissed card back nor moves a project (TASK-0848). Whether there is a
 *  bar is in it, and where the bar stands is not: a bar that only moved is
 *  moved in place (TASK-0855). */
function projectBackKey(h: ProjectHealth): string {
  return h.back ? `${h.back.brief}|${h.back.title}|${h.back.bar ? 'bar' : ''}` : '';
}

/** What a dismiss remembers about the card's workers and health (TASK-0420's
 *  fingerprint). Glyphs, not texts: "tests running 41%" becoming 42% must not
 *  bring a dismissed card back, a run finishing must. The git counts are in
 *  the fingerprint already. */
function projectHealthKey(h: ProjectHealth): string {
  return [
    h.workers.map((w) => w.name).join(','),
    ...h.health.filter((p) => p.kind === 'ci' || p.kind === 'tests' || p.kind === 'restart')
      .map((p) => `${p.kind}:${p.glyph}`),
    // A new issue waiting on your check brings a dismissed card back; the
    // count is the change (TASK-0810).
    ...h.health.filter((p) => p.kind === 'checks').map((p) => `checks:${p.text}`),
  ].join(';');
}

/** The worker a permission prompt holds, as its worker card names it: `main`
 *  for the session itself, else the agent's kind from the session, else "a
 *  subagent" while the session has not listed it yet. */
function approvalWorker(a: { agent_id?: string }, session: WkSession | null | undefined): string {
  if (!a.agent_id) return 'main';
  const all = [...(session?.agents ?? []), ...(session?.agents_done ?? [])];
  const agent = all.find((x) => x.id === a.agent_id);
  return agent?.type || 'a subagent';
}

/** The prompt card's first line: "planner wants to run", "main wants to use Write". */
function approvalHeadline(a: { agent_id?: string; tool: string }, session: WkSession | null | undefined): string {
  const what = a.tool === 'Bash' ? 'run' : `use ${a.tool}`;
  return `${approvalWorker(a, session)} wants to ${what}`;
}

/** How long a prompt has waited: "40 s", "3 min", "2 h"; '' with no time. */
function waitedText(ts: string | undefined, nowMs: number): string {
  const at = ts ? Date.parse(ts) : NaN;
  if (!Number.isFinite(at)) return '';
  const s = Math.max(0, Math.round((nowMs - at) / 1000));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  return `${Math.floor(s / 3600)} h`;
}

/** What the Projects panel's order follows (TASK-0735, Edwin: "only change
 *  order when actually something changes in the project themselves"). Only
 *  facts that selecting a project cannot change: the session's state (not
 *  each hook event, or two busy projects would keep swapping), git's counts,
 *  CI's run and result, and the test run's result. `undefined` is not known
 *  yet. Opening a project, "since you looked" and the card's workers, which
 *  switch to the open project's own reading, are left out on purpose. */
interface ProjectChange {
  state?: string;
  dirty?: number;
  ahead?: number | null;
  ci?: string;
  tests?: string;
}
/** A project's change facts as last seen, and when one last changed (ms). */
interface ProjectChangeStamp { key: ProjectChange; at: number }

function projectChangeKey(row: PhRow | null | undefined, agentState: string | undefined): ProjectChange {
  const key: ProjectChange = {};
  if (agentState) key.state = agentState;
  if (typeof row?.dirty === 'number') key.dirty = row.dirty;
  if (row && row.ahead !== undefined) key.ahead = row.ahead;
  // The run's link names the run; its text carries an age that moves alone.
  const ci = row?.facts?.ci;
  if (ci) key.ci = `${ci.state}|${ci.url ?? ''}`;
  const tests = row?.facts?.tests;
  if (tests) key.tests = `${tests.state}|${tests.glyph}`;
  return key;
}

/** The stamp after a new reading. A fact known before and now, and
 *  different, is a change at `now`; a fact arriving for the first time is
 *  not. A project seen for the first time takes `firstAt`, when its session
 *  last did something, and so does one whose session state arrives after its
 *  other facts, as it often does at start-up (TASK-0736). */
function stampProjectChange(
  prev: ProjectChangeStamp | undefined, key: ProjectChange, now: number, firstAt: number,
): ProjectChangeStamp {
  if (!prev) return { key, at: firstAt };
  const fields = Object.keys(key) as Array<keyof ProjectChange>;
  const changed = fields.some((f) => f in prev.key && prev.key[f] !== key[f]);
  const stateArrived = key.state !== undefined && !('state' in prev.key);
  const at = changed ? now : stateArrived ? Math.max(prev.at, firstAt) : prev.at;
  return { key: { ...prev.key, ...key }, at };
}

/** "last seen just now", "last seen 25 min ago", "last seen 3 h ago". */
function lastSeenText(readAt: number, nowMs: number): string {
  const min = Math.max(0, Math.floor((nowMs - readAt) / 60_000));
  if (min < 1) return 'last seen just now';
  if (min < 60) return `last seen ${min} min ago`;
  return `last seen ${Math.floor(min / 60)} h ago`;
}

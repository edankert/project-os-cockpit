// What each project's own sidecar knows for its project card (FEAT-0169 /
// TASK-0714, DES-0017 plate 1).
//
// A card's health line and worker dots need four things only that project's
// sidecar can say: CI and the latest test run (the `health` block of
// `/api/cockpit/project-row`, worded there), whether the sidecar is behind
// the code on disk (`/api/cockpit/runtime`'s `sidecar_stale`), the open
// issues that wait on your check (the project row's `checks`, TASK-0810), and the live
// session with its agents (`/api/cockpit/state`'s `session`, the same shape
// the right pane's worker cards are built from). The git counts are not here:
// `fleet-health.ts` already holds them for every workspace.
//
// **Unknown is never 0.** A workspace with no sidecar, or one that did not
// answer, has `live: false` and every fact `null`. A fact the sidecar could
// not read is `null` too; a session that is not running is `session: null`
// with `sessionKnown: true`.
//
// "Older than the cockpit" (FEAT-0169, decision 2) is `sidecar_stale`: the
// sidecar's own comparison of its start time with the newest source file of
// the package it runs, which is the cockpit's. One definition of "behind",
// made where the answer is known (ISS-0140), so the shell does not keep a
// second one.
//
// It imports nothing from Electron, so the node suite runs it as built.

/** One worded fact from `project_row.health_fact`. */
export interface HealthFact {
  state: string;
  glyph: string;
  text: string;
  bad: boolean;
  url?: string;
}

export interface ProjectFacts {
  /** A sidecar answered this pass. When false, every fact is unknown. */
  live: boolean;
  ci: HealthFact | null;
  tests: HealthFact | null;
  /** The sidecar is behind the code on disk; null when unknown. */
  sidecarStale: boolean | null;
  /** The issues that wait on your check; null when unknown (TASK-0810). */
  checks: ChecksFact | null;
  /** The running session as `/api/cockpit/state` serves it, or null when
   *  none is running or it is unknown; `sessionKnown` says which. */
  session: unknown | null;
  /** `/api/cockpit/state` answered, so a null session means none is running. */
  sessionKnown: boolean;
  /** When this was read, ms since the epoch. */
  readAt: number;
}

/** The open issues that wait on your check by hand, from the project row's
 *  `checks` (TASK-0810): how many, their IDs, and "2 checks for you". */
export interface ChecksFact { total: number; ids: string[]; text: string }

/** `fetch`, narrowed to what this reads, so the test can stand in for it. */
export type JsonFetcher = (url: string) => Promise<unknown | null>;

/** How long one read may take. A slow sidecar gives unknowns, not a stall. */
export const FACTS_TIMEOUT_MS = 1500;

/** The default fetcher: JSON on a 2xx, null on anything else. */
export async function fetchJson(url: string): Promise<unknown | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), FACTS_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { signal: ctl.signal });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function unknownFacts(now: number): ProjectFacts {
  return { live: false, ci: null, tests: null, sidecarStale: null, checks: null, session: null, sessionKnown: false, readAt: now };
}

export function healthFact(v: unknown): HealthFact | null {
  if (!v || typeof v !== 'object') return null;
  const f = v as Record<string, unknown>;
  if (typeof f.text !== 'string' || typeof f.state !== 'string') return null;
  return {
    state: f.state, text: f.text,
    glyph: typeof f.glyph === 'string' ? f.glyph : '',
    bad: f.bad === true,
    ...(typeof f.url === 'string' && f.url ? { url: f.url } : {}),
  };
}

/** The project row's `checks`, or null when it is missing or misshapen: a
 *  sidecar older than TASK-0810 has none, and that is unknown, not 0. */
export function checksFact(v: unknown): ChecksFact | null {
  if (!v || typeof v !== 'object') return null;
  const f = v as Record<string, unknown>;
  if (typeof f.total !== 'number' || typeof f.text !== 'string' || !Array.isArray(f.ids)) return null;
  return { total: f.total, ids: f.ids.filter((id): id is string => typeof id === 'string'), text: f.text };
}

/** One project's facts from its sidecar at `url`, or unknowns with none. */
export async function readProjectFacts(
  url: string | null,
  fetcher: JsonFetcher = fetchJson,
  now: number = Date.now(),
): Promise<ProjectFacts> {
  if (!url) return unknownFacts(now);
  const [row, runtime, state] = await Promise.all([
    fetcher(`${url}/api/cockpit/project-row`),
    fetcher(`${url}/api/cockpit/runtime`),
    fetcher(`${url}/api/cockpit/state`),
  ]);
  if (row === null && runtime === null && state === null) return unknownFacts(now);
  const health = (row as { health?: { ci?: unknown; tests?: unknown } } | null)?.health ?? null;
  const checks = (row as { checks?: unknown } | null)?.checks;
  const stale = (runtime as { sidecar_stale?: unknown } | null)?.sidecar_stale;
  const session = (state as { session?: unknown } | null)?.session;
  return {
    live: true,
    ci: healthFact(health?.ci),
    tests: healthFact(health?.tests),
    sidecarStale: typeof stale === 'boolean' ? stale : null,
    checks: checksFact(checks),
    session: state !== null && session && typeof session === 'object' ? session : null,
    sessionKnown: state !== null,
    readAt: now,
  };
}

/** Whether two readings would draw a card differently; `readAt` aside. */
export function factsDiffer(a: ProjectFacts | undefined, b: ProjectFacts): boolean {
  if (!a) return true;
  const strip = (f: ProjectFacts) => JSON.stringify({ ...f, readAt: 0 });
  return strip(a) !== strip(b);
}

// ---- The last facts, kept (TASK-0729) -------------------------------------
//
// A sidecar runs only for a project you have opened, so after a restart most
// cards had no CI and no workers until clicked. Edwin, 2026-10-27: "just keep
// the last information somewhere like we already do for other info." So the
// shell keeps each project's last facts, saves them in its data folder and
// loads them at start-up, and a project with no sidecar keeps what was last
// read instead of dropping to unknown. `live: false` with a session says the
// session was last seen at `readAt`, not that it is running now.

/** CI and tests from the cold pass, read from the project's files. */
export interface ColdHealth { ci: HealthFact | null; tests: HealthFact | null }

/** A saved session older than this is dropped: nothing hours old is "the
 *  active session". */
export const SAVED_SESSION_MAX_MS = 12 * 60 * 60_000;

/** What a project shows after a read. A live read wins. Without one, the
 *  last facts stay, marked not live, with nothing said about a sidecar that
 *  is not there; the cold pass's CI and tests replace theirs, being read from
 *  the files now. */
export function carryFacts(
  prev: ProjectFacts | undefined,
  read: ProjectFacts,
  cold: ColdHealth | undefined,
  now: number,
): ProjectFacts {
  if (read.live) return read;
  let out: ProjectFacts = prev ? { ...prev, live: false, sidecarStale: null } : read;
  if (out.session && now - out.readAt > SAVED_SESSION_MAX_MS) {
    out = { ...out, session: null, sessionKnown: false };
  }
  if (cold) out = { ...out, ci: cold.ci, tests: cold.tests };
  return out;
}

/** How many reads in a row a running sidecar may miss before its project's
 *  facts go to the saved reading (TASK-0741). One read missing the timeout
 *  showed "seen just now" for 15 s, until the next read. */
export const MISSES_BEFORE_NOT_LIVE = 2;

/** Whether a missed read leaves the last live facts as they are: the facts
 *  were live, the project has a sidecar, and it has missed fewer reads in a
 *  row than `MISSES_BEFORE_NOT_LIVE`. */
export function holdsLive(prev: ProjectFacts | undefined, hasSidecar: boolean, missed: number): boolean {
  return !!prev?.live && hasSidecar && missed > 0 && missed < MISSES_BEFORE_NOT_LIVE;
}

/** The saved form: the version, then each project's facts by workspace id. */
export function savedFactsJson(facts: Map<string, ProjectFacts>): string {
  return JSON.stringify({ version: 1, facts: Object.fromEntries(facts) });
}

/** The saved facts, loaded as not live. Anything unreadable is skipped, and
 *  a session past `SAVED_SESSION_MAX_MS` is dropped. */
export function loadSavedFacts(text: string, now: number): Map<string, ProjectFacts> {
  const out = new Map<string, ProjectFacts>();
  let data: unknown;
  try { data = JSON.parse(text); } catch { return out; }
  const d = data as { version?: unknown; facts?: unknown };
  if (!d || d.version !== 1 || !d.facts || typeof d.facts !== 'object') return out;
  for (const [id, raw] of Object.entries(d.facts as Record<string, unknown>)) {
    const f = raw as Record<string, unknown>;
    if (!f || typeof f !== 'object' || typeof f.readAt !== 'number') continue;
    const loaded: ProjectFacts = {
      live: true,
      ci: healthFact(f.ci),
      tests: healthFact(f.tests),
      sidecarStale: null,
      checks: checksFact(f.checks),
      session: f.session && typeof f.session === 'object' ? f.session : null,
      sessionKnown: f.sessionKnown === true,
      readAt: f.readAt,
    };
    out.set(id, carryFacts(loaded, unknownFacts(now), undefined, now));
  }
  return out;
}

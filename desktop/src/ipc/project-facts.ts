// What each project's own sidecar knows for its project card (FEAT-0169 /
// TASK-0714, DES-0017 plate 1).
//
// A card's health line and worker dots need four things only that project's
// sidecar can say: CI and the latest test run (the `health` block of
// `/api/cockpit/project-row`, worded there), whether the sidecar is behind
// the code on disk (`/api/cockpit/runtime`'s `sidecar_stale`), and the live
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
  /** The running session as `/api/cockpit/state` serves it, or null when
   *  none is running or it is unknown; `sessionKnown` says which. */
  session: unknown | null;
  /** `/api/cockpit/state` answered, so a null session means none is running. */
  sessionKnown: boolean;
  /** When this was read, ms since the epoch. */
  readAt: number;
}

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
  return { live: false, ci: null, tests: null, sidecarStale: null, session: null, sessionKnown: false, readAt: now };
}

function fact(v: unknown): HealthFact | null {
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
  const stale = (runtime as { sidecar_stale?: unknown } | null)?.sidecar_stale;
  const session = (state as { session?: unknown } | null)?.session;
  return {
    live: true,
    ci: fact(health?.ci),
    tests: fact(health?.tests),
    sidecarStale: typeof stale === 'boolean' ? stale : null,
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

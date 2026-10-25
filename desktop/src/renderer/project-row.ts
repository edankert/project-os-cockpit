// The strip's project row (FEAT-0162 / TASK-0683), narrowed by FEAT-0163 to
// the test run and CI on line 1 of the Now band above the cockpit's terminal.
//
// **The row works nothing out itself.** The sidecar words every fact
// (`GET /api/cockpit/project-row`, `project_row.py`). The route still answers
// the focus item, the validator counts, the needs-you count and the routing
// hint; the band leaves them out. This file only decides the order, which
// facts are left out, how each one looks and what a click on it opens.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

interface PrFact { text: string }
interface PrFocus extends PrFact { id: string; status: string; phase: string; rel: string }
interface PrValidator extends PrFact { errors: number; review_stale: number }
interface PrNeeds extends PrFact { total: number }
interface PrTests extends PrFact { state: string; live: boolean }
interface PrCi extends PrFact { state: string; url: string }
interface PrPayload {
  focus: PrFocus | null;
  validator: PrValidator | null;
  needs_you: PrNeeds | null;
  tests: PrTests | null;
  ci: PrCi | null;
  route: string | null;
}

/** What a click on a part opens. */
type PrOpen = { page: 'tests' };

interface PrPart {
  key: 'tests' | 'ci';
  text: string;
  /** `error` (red), `running` (a running mark), `ok`, `dim`, or ''. */
  tone: string;
  title: string;
  open: PrOpen | null;
}

/** The test run and CI, the two facts line 1 of the Now band keeps from the
 *  project row (FEAT-0163 / TASK-0692). The focus item became the band's
 *  trail; the validator counts, the needs-you counts and the routing hint
 *  left the strip, because the window already shows each of them elsewhere
 *  (Edwin, 2026-10-25). A fact that is missing or empty is left out. */
function projectRowParts(row: PrPayload | null): PrPart[] {
  if (!row) return [];
  const parts: PrPart[] = [];
  if (row.tests && row.tests.text) {
    const tone = row.tests.live ? 'running'
      : row.tests.state === 'passing' ? 'ok' : 'error';
    parts.push({
      key: 'tests', text: row.tests.text, tone,
      title: 'The latest test run: open the Tests page', open: { page: 'tests' },
    });
  }
  if (row.ci && row.ci.text) {
    parts.push({
      key: 'ci', text: row.ci.text, tone: row.ci.state === 'failed' ? 'error' : 'running',
      title: 'The latest CI runs: open the Tests page', open: { page: 'tests' },
    });
  }
  return parts;
}

/** True while the row shows something that moves on its own: a test run
 *  or a CI workflow that is running. The renderer then reads it more often. */
function projectRowIsLive(row: PrPayload | null): boolean {
  return !!(row && ((row.tests && row.tests.live) || (row.ci && row.ci.state === 'running')));
}

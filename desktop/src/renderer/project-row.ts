// The strip's project row (FEAT-0162 / TASK-0683): where the project stands,
// in the strip above the cockpit's terminal. It replaces the project line
// above the Claude prompt in cockpit terminals.
//
// **The row works nothing out itself.** The sidecar words every fact
// (`GET /api/cockpit/project-row`, `project_row.py`) and the shell words the
// other projects' count (`ipc/needs-others.ts`). This file only decides the
// order, which facts are left out, and how each one looks and what a click
// on it opens.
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
interface PrOthers { count: number; partial: boolean; text: string }

/** What a click on a part opens. */
type PrOpen = { note: string } | { page: 'tests' } | { page: 'needs-you' };

interface PrPart {
  key: 'focus' | 'validator' | 'needs' | 'tests' | 'ci' | 'route';
  text: string;
  /** `error` (red), `running` (a running mark), `ok`, `dim`, or ''. */
  tone: string;
  title: string;
  open: PrOpen | null;
}

/** The row's parts, left to right. A fact that is missing or empty is left
 *  out, so nothing is ever shown as 0. */
function projectRowParts(row: PrPayload | null, others: PrOthers | null): PrPart[] {
  if (!row) return [];
  const parts: PrPart[] = [];
  if (row.focus && row.focus.text) {
    parts.push({
      key: 'focus', text: row.focus.text, tone: '',
      title: `The focus item: open ${row.focus.id}`,
      open: row.focus.rel ? { note: row.focus.rel } : null,
    });
  }
  if (row.validator && row.validator.text) {
    parts.push({
      key: 'validator', text: row.validator.text, tone: row.validator.errors > 0 ? 'error' : '',
      title: "The docs validator's findings for this project", open: null,
    });
  }
  const needs = [row.needs_you?.text, others?.text].filter((t): t is string => !!t);
  if (needs.length) {
    parts.push({
      key: 'needs', text: needs.join(' · '), tone: '',
      title: 'What needs you: open Needs you', open: { page: 'needs-you' },
    });
  }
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
  if (row.route) {
    parts.push({
      key: 'route', text: `route: ${row.route}`, tone: 'dim',
      title: 'What kind of work the focus item is in, from the routing hint', open: null,
    });
  }
  return parts;
}

/** True while the row shows something that moves on its own: a test run
 *  or a CI workflow that is running. The renderer then reads it more often. */
function projectRowIsLive(row: PrPayload | null): boolean {
  return !!(row && ((row.tests && row.tests.live) || (row.ci && row.ci.state === 'running')));
}

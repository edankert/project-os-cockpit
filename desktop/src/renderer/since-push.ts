// The overview's third section, Since the last push (FEAT-0168 / TASK-0713,
// DES-0017 plate 1).
//
// The count of commits not pushed and the Push button, then one row per
// feature: its ID, how many of the commits are its, and the latest one's
// subject, then "no feature" last. The rows are the sidecar's
// `/api/cockpit/unpushed` (TASK-0712), which decides which feature a commit is
// for; this file decides only what the section says.
//
// Nothing is drawn when nothing is unpushed. A count nobody can take is said
// in words, never as zero (ADR-0027, admission test 4).
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

interface SpGroup {
  id: string; title: string; rel: string | null;
  count: number; subject: string; sha: string; when: string;
}
interface SpPayload {
  total: number | null;
  kind: 'backup' | 'deploy' | 'none';
  groups: SpGroup[];
}
interface SpRow {
  /** The feature's ID, or '' for the no-feature row. */
  id: string; title: string; rel: string | null;
  /** "3 commits". */
  count: string;
  subject: string;
}
interface SpModel {
  /** The line beside the heading: "63 commits not pushed". */
  line: string;
  /** Offer the Push button: there is something to push and a remote to push it to. */
  push: boolean;
  /** The remote's kind, which `buildPushControl` reads to refuse a deploy remote. */
  kind: 'backup' | 'deploy' | 'none';
  /** The remote deploys, so the section says why it will not push: in the
   *  push control's own words, which `buildPushControl` writes once. */
  refused: boolean;
  total: number;
  rows: SpRow[];
}

/** What the no-feature row is called. */
const SP_NO_FEATURE = 'no feature';

const spCommits = (n: number): string => `${n} commit${n === 1 ? '' : 's'}`;

/** The section, or null when there is nothing to draw: nothing unpushed. */
function sinceLastPushModel(payload: SpPayload | null | undefined): SpModel | null {
  if (!payload) return null;
  const kind = payload.kind;
  if (kind === 'none') {
    // Not "nothing to push" but "nowhere to push to".
    return { line: 'No remote, so nothing here is backed up', push: false, kind, refused: false, total: 0, rows: [] };
  }
  if (payload.total === null || payload.total === undefined) {
    return { line: 'No upstream set, so nothing can say what is not pushed', push: false, kind, refused: false, total: 0, rows: [] };
  }
  if (payload.total <= 0) return null;
  const rows = (payload.groups ?? []).map((g) => ({
    id: g.id, title: g.id ? g.title : SP_NO_FEATURE, rel: g.rel,
    count: spCommits(g.count), subject: g.subject,
  }));
  return {
    line: `${spCommits(payload.total)} not ${kind === 'deploy' ? 'deployed' : 'pushed'}`,
    push: true, kind,
    refused: kind === 'deploy',
    total: payload.total,
    rows,
  };
}

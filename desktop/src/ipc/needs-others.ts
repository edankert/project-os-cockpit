// What needs the person in the other projects, worded for the strip's project
// row (FEAT-0162 / TASK-0683).
//
// The strip is in the shell's own window, so it asks the main process over
// IPC instead of reading `needs-elsewhere.json` as the Claude plugin does
// (FEAT-0157). The rules are the plugin's (`segmentFacts` in
// `desktop/plugin/claude-code/hooks/register.ts`), so the row and the line
// say the same thing: a project's count is added only when it is under a day
// old; a missing or older one makes the total `M+`; the fact is shown only
// above zero and never as 0.
//
// It imports nothing from Electron, so the node suite runs it as built.

import { NeedsCount } from './needs-count';

/** A project's own count is too old to add up after a day. */
export const COUNT_FRESH_MS = 24 * 60 * 60_000;

export interface NeedsOthers {
  /** The sum of the fresh counts. */
  count: number;
  /** True when a project's count was missing or older than a day. */
  partial: boolean;
  /** `5 in other projects`, `5+ in other projects`, or '' at zero. */
  text: string;
}

/** The other projects' count for `selfId`'s strip, from every workspace's. */
export function needsOthers(
  selfId: string,
  rows: { id: string; count: NeedsCount }[],
  now: number,
): NeedsOthers {
  let count = 0;
  let partial = false;
  for (const row of rows) {
    if (row.id === selfId) continue;
    const at = row.count.asOf ? Date.parse(row.count.asOf) : NaN;
    if (typeof row.count.count === 'number' && Number.isFinite(at) && now - at < COUNT_FRESH_MS) {
      count += row.count.count;
    } else {
      partial = true;
    }
  }
  return { count, partial, text: count > 0 ? `${count}${partial ? '+' : ''} in other projects` : '' };
}

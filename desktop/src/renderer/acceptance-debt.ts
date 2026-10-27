// Acceptance debt on the Tests page (FEAT-0166 / TASK-0718).
//
// Acceptance debt is the gap between what the record claims and what it
// shows, read from `/api/cockpit/acceptance-debt` (`criteria.debt_payload`):
// requirements no test covers, open criteria on live notes, and criteria
// ticked with no evidence. It was a card in the overview's record column
// until TASK-0702 removed the column; Edwin agreed on 2026-10-27 that it
// belongs on the Tests page.
//
// **It adds nothing to any badge.** None of it is owed to a person on a
// deadline (TASK-0295's reason): the point is that the gap is visible.
//
// This file decides what the section says; `renderer.ts` fetches and lays it
// out. Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

interface AdRow { id?: string; title?: string; rel?: string; status?: string }
interface AdPayload {
  unverified?: AdRow[];
  unresolved?: AdRow[];
  evidence_free?: AdRow[];
  total?: number;
}
interface AdGroup {
  key: 'unverified' | 'unresolved' | 'evidence-free';
  /** "12 unverified · no test covers them" */
  head: string;
  /** The rows drawn at first. */
  shown: AdRow[];
  /** The rows behind "…and N more", drawn on a click so none is dropped. */
  rest: AdRow[];
}
interface AdModel { total: number; groups: AdGroup[] }

/** How many rows each group draws before it folds the rest. */
const AD_SHOWN = 4;

/** The section's groups, or null when there is no debt: a total of zero, or
 *  no payload, draws nothing. An empty group is left out. */
function acceptanceDebtModel(payload: AdPayload | null | undefined, shown: number = AD_SHOWN): AdModel | null {
  if (!payload) return null;
  const total = payload.total ?? 0;
  if (!(total > 0)) return null;
  const spec: Array<[AdGroup['key'], AdRow[] | undefined, string, string]> = [
    ['unverified', payload.unverified, 'unverified', 'no test covers them'],
    ['unresolved', payload.unresolved, 'unresolved', 'open criteria on live notes'],
    ['evidence-free', payload.evidence_free, 'evidence-free', 'ticked with nothing behind it'],
  ];
  const groups: AdGroup[] = [];
  for (const [key, rows, label, why] of spec) {
    const list = rows ?? [];
    if (!list.length) continue;
    groups.push({ key, head: `${list.length} ${label} · ${why}`, shown: list.slice(0, shown), rest: list.slice(shown) });
  }
  return groups.length ? { total, groups } : null;
}

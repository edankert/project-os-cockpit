---
type: "[[change]]"
id: CHG-20261027-The-Open-Agent-Requests-Wait-On-You-Under-No-Phase
title: "The proposals and questions agents leave in the review ledger count on the overview's badge again, as one Review row under No phase"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0719-The-No-Phase-Line-Has-A-Review-Row-For-Open-Agent-Requests]]", "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
commit: "342a94c"
pr: ""
impacts: ["src/project_os_cockpit/obligations.py", "desktop/src/renderer/phase-list.ts", "desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-What-Waits-On-You-Sits-Under-Its-Phase]]"]
---

# The open agent requests wait on you, under No phase

## Summary

When an agent leaves a proposal or a question for Edwin in the review ledger, the overview now says so again. The left pane's No phase line ends with one row, "Review · 2 agent requests", and clicking it opens the review page. The overview's badge counts each open entry, so this repo's overview badge reads 2.

Until TASK-0702 a link under the overview's Reviewed card did this. That card went, and on 2026-10-26 the ledger held 2 open entries that nothing in the shell pointed to. Edwin agreed on 2026-10-27 that they belong in the list of what waits on him.

## Impact

- **The overview's left pane**: one Review row, last on the No phase line, only while an entry is open.
- **The overview's badge** and the total count each open entry. This repo's total goes from 5 to 7.
- **The Home window** names them too, because its owed list is built from the overview's landing, which gains a "Review 2 agent requests" group.
- **`/api/cockpit/obligations`**: a note-less kind `agent request`, one counted row per open entry. Each row has view `overview`, group `none`, verb Review, `url` and `action` `~review`, and `detail` `proposal` or `question`.
- **A ledger change refreshes the badges.** The sidecar already published `cockpit:review-request` when an entry was added or resolved; the renderer now listens for it.
- **Capability register**: dated lines on `shell.nav.needs-you`, `shell.overview.phase-list` and `api.read.obligations`.

## Two readings to know about

- **Draft requirements are not counted again.** The review page lists them among its Proposals, but they are not ledger entries and already count as their own Approve rows. Only the ledger's open entries count here.
- **An annotation is counted.** The ledger has three kinds: review, question and annotation. The review page lists an open annotation among the proposals, so it counts here too, as a proposal.

## Verification

- **Tests:** desktop 287 passed; pytest 2401 passed, 16 skipped.
  - `tests/test_agent_requests_row.py` is new: 4 tests on a fixture ledger with two open entries and one resolved. They cover the rows, no row when none is open, the badge and the total, and the count against the review page.
  - `desktop/tests/phase-list.test.mjs` gains 2 tests: the single row under No phase opening `~review`, and the listener that refreshes the badges.
- **Mutations:** 14 mutations each failed a test. Among them: resolved entries counted, the rows not counted, the wrong view, verb or route, one row per request in the list, no row, the row first, and no listener.

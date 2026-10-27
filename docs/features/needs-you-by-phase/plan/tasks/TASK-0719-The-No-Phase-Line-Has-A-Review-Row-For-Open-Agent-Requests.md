---
type: "[[task]]"
id: TASK-0719
aliases: ["TASK-0719"]
title: "The No phase line in the left pane has a Review row when the review ledger holds an open agent request, and the row opens the review page"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27, answering the two facts TASK-0702 left without a place: 'both suggestions agreed, add them as tasks and start TASK-0703'"
  - "[[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]], 'Where the record column's facts are now'"
parent: "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
effort: "S"
due: ""
depends: ["[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]", "[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]"]
blocks: ["[[TASK-0699-Needs-You-By-Phase-Is-Proved-And-The-Register-Updated]]"]
related: ["[[TASK-0378]]", "[[ISS-0126]]"]
tests: ["[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---

# The No phase line has a Review row for open agent requests

The review ledger is where agents leave proposals and questions for Edwin. Until TASK-0702, a link under the overview's Reviewed card named how many were open and opened the review page (`~review`). That card is gone, and on 2026-10-26 the ledger held 2 open entries that nothing in the shell pointed to. Edwin agreed on 2026-10-27 that they belong in the left pane's list of what waits on him, as a row under "No phase", which TASK-0698 draws.

## Definition of Done

- [ ] When the review ledger holds at least one open proposal or question, the No phase line has one row: the red verb "Review", then "N agent requests". Clicking it opens `~review`.
- [ ] With no open entry there is no row.
- [ ] The row counts as waiting: the waiting list's total and the overview's badge include N. The sidecar serves it with the other waiting rows, group `none`, so the badge and the list are counted in one place (ADR-0027).
- [ ] The row's count equals what the review page lists as open.
- [ ] Tests: the sidecar row from a fixture ledger with open and resolved entries; no row with none open; the badge total including it; the renderer drawing it under No phase and opening `~review`.
- [ ] The capability register's `shell.nav.needs-you` row names the Review row, in the same commit as this task's change note.

## Steps

- [ ] Read the removed `openReviewRequestCount` (`git show 2b6799e^:desktop/src/renderer/renderer.ts`), which counted the `proposals` and `questions` groups of `/api/cockpit/review-queue`.
- [ ] Read how TASK-0697 builds the waiting rows and add the ledger row there, not in the renderer.

## Notes

- Before 2b6799e the link appeared only when something was open, never otherwise (TASK-0378). The row keeps that rule.

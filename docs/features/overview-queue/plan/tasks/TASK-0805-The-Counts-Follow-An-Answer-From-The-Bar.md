---
type: "[[task]]"
id: TASK-0805
aliases: ["TASK-0805"]
title: "The top bar's badges and the left pane's total follow an answer from the bar"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]], Agent pre-walk, 2026-10-29"]
parent: "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0798-The-Quiet-Bar-Counts-What-Still-Waits]]"]
tests: []
---

# The counts follow an answer from the bar

After all six overview rows were answered from the bar, the top bar's badges still showed 3, 3 and 6, and the left pane still said "6 waiting on you", while the sidecar counted 0. The agent pre-walk of TST-0112 found it on 2026-10-29. An answer from the status row refetched the counts; an answer from the bar never did.

`barAnswer` now calls `refreshObligationBadges` after every answer the sidecar takes, the same call the status row makes. It runs after `queueAnswered`, so a row the bar has just hidden is settled by the refetched list. The row stays gone if the sidecar no longer lists it, and comes back if the answer only recorded something.

The pre-walk left this unfixed because six queue tests broke. Their fake sidecar said it listed no rows at all, so the refetch emptied the overview. The fake now gives no payload until a test sets the rows (`desktop/tests/queue-harness.mjs`), as a sidecar that cannot be reached would. The tests about settling set the rows, and are unchanged except one.

## Definition of Done
- [x] `barAnswer` refetches the counts after an answer the sidecar takes, after `queueAnswered`.
- [x] `desktop/tests/overview-queue.test.mjs` checks the refetched total in both cases: the row still listed (5) and the row decided (4). The decided case now checks the drawn rows, because the refetch settles the bar's own hide. The test fails without the call.
- [x] The bar wiring test's fake window has a no-op `refreshObligationBadges`.
- [x] Desktop suite: 500 passed.
- [x] A change note and a register line.

## Files it touches
- `desktop/src/renderer/renderer.ts`: `barAnswer`.
- `desktop/tests/queue-harness.mjs`, `desktop/tests/overview-queue.test.mjs`, `desktop/tests/answer-bar-wiring.test.mjs`.

## Result

Done 2026-10-29 in [[CHG-20261029-AA-The-Counts-Follow-An-Answer-From-The-Bar]].

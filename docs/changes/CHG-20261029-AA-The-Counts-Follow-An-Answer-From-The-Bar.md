---
type: "[[change]]"
id: CHG-20261029-AA-The-Counts-Follow-An-Answer-From-The-Bar
aliases: ["CHG-20261029-AA-The-Counts-Follow-An-Answer-From-The-Bar"]
title: "The top bar's badges and the left pane's total follow an answer from the bar"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0805-The-Counts-Follow-An-Answer-From-The-Bar]]"]
commit: "0164946"
impacts: ["desktop/src/renderer/renderer.ts"]
---

# The counts follow an answer from the bar

After an answer from the bar, the top bar's badges and the left pane's "N waiting on you" now count again, as they already did after a change on the status row. Before, they kept their old numbers until something else refreshed them.

## What changed
- `barAnswer` calls `refreshObligationBadges` after every answer the sidecar takes, after the overview has hidden the answered row. The refetched list then settles that row: it stays gone if the sidecar no longer lists it, and comes back if the answer only recorded something.
- The queue tests' fake sidecar gives no list of rows until a test sets one, instead of an empty list.

## Verification
- `desktop/tests/overview-queue.test.mjs` checks the refetched total for a row still listed and a row decided; it fails without the call.
- Desktop suite: 500 passed, 0 failed.

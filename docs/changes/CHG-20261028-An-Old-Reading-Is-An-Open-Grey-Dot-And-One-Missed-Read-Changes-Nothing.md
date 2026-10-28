---
type: "[[change]]"
id: CHG-20261028-An-Old-Reading-Is-An-Open-Grey-Dot-And-One-Missed-Read-Changes-Nothing
title: "A card whose workers come from an old reading has an open grey dot, and one missed read changes nothing"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0741-An-Old-Reading-Is-An-Open-Grey-Dot-And-One-Missed-Read-Changes-Nothing]]"]
commit: "d9f0049"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/ipc/project-facts.ts", "desktop/src/ipc/fleet-health.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot]]"]
---

# An old reading is an open grey dot, and one missed read changes nothing

## Summary

The "seen 25 min ago" line is gone from the project cards. Edwin found it distracting, because it came and went. When a card's workers come from the last reading of a project with no sidecar running now, the dot before the name is an open grey ring instead. Hovering the ring says when the project was read. A filled grey dot still means no active session, and a live session keeps its colour.

The line came and went for two reasons. A project not opened since the cockpit started showed it until it was opened, which is expected. And a project whose sidecar is running showed it for 15 s whenever one read missed the 1.5 s timeout. Now a running sidecar has to miss two reads in a row before its card switches to the saved reading. A project with no sidecar switches at once, as before.

## Risk scan

None applies. One missed read now leaves a card unchanged for up to 15 s more. If a sidecar really has stopped, its card says so after the second missed read, 30 s at most.

## Verification

- `desktop/tests/project-cards.test.mjs`, "workers from an old reading give an open grey ring": the ring and its hover, no seen line, and no ring for a live reading, a live session state or a card waiting for you.
- `desktop/tests/project-health.test.mjs`, "a running sidecar's facts stay live after one missed read": `holdsLive` and the refresh's miss count.
- 9 mutations each fail a test.
- Live harness at the panel's real width: your-sudoku's old reading has the open ring, your-trainer is amber, and neither card has a seen line.
- Desktop 355 passed.

---
type: "[[change]]"
id: CHG-20261028-The-Since-Line-Stays-When-A-Project-Is-Opened-And-At-Start-Up
title: "The since-line stays when a project is opened and at start-up"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0744-The-Since-Line-Stays-When-A-Project-Is-Opened-And-At-Start-Up]]"]
commit: "1fcc8c0"
pr: ""
impacts: ["desktop/src/ipc/fleet-health.ts", "desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-A-Project-Card-Keeps-Its-Size-When-A-Project-Is-Opened]]"]
---

# The since-line stays when a project is opened and at start-up

## Summary

A project card's since-line ("3 need you · 10 status changes · since 85d ago") no longer disappears for up to 30 s when the project is opened. After a restart, each card shows its last line straight away instead of waiting for the first readings.

The line went because opening a project starts its sidecar, and the shell replaced the project's row with the sidecar's validation row, which has no since-line counts. The card then waited until the panel next asked the sidecar, at most every 30 s. On Edwin's screen, five projects opened in seven seconds and three lost their line at once.

Now the shell keeps the background pass's counts on the row until the sidecar's own counts arrive. The panel asks a sidecar for its counts as soon as the sidecar is ready. And the panel remembers each card's last counts in the window's storage, so a restart shows them until a new reading arrives.

## Risk scan

None applies. The remembered counts are a convenience in the window's storage; storage that fails or holds rubbish only costs the lines after a restart.

## Verification

- `desktop/tests/fleet-health.test.mjs`, "a sidecar taking over a row keeps the background pass's since-line counts": the first validation row and a later validation event both keep the counts, against a stand-in sidecar.
- `desktop/tests/project-cards.test.mjs`, "each card's last since-line counts survive a restart": remembered, shown after a restart, a live reading wins, rubbish and failing storage change nothing; the ready event asks for the counts at once.
- 10 mutations each fail a test.
- Desktop 359 passed.

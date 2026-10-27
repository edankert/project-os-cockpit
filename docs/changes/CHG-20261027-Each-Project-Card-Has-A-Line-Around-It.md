---
type: "[[change]]"
id: CHG-20261027-Each-Project-Card-Has-A-Line-Around-It
title: "Each project card has a line around it, as the worker cards do"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0738-Each-Project-Card-Has-A-Line-Around-It]]"]
commit: "e2e135d"
pr: ""
impacts: ["desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page]]"]
---

# Each project card has a line around it

## Summary

Each card in the Projects panel now has a thin line around it, so you can see where one card ends and the next begins. Edwin found that hard after each worker got a line of its own, which makes a card up to six lines tall. He chose this from four options drawn on the same cards.

The line is the one around a worker card in the right pane: 1 px in the border colour, with rounded corners. Cards are 6 px apart. The open project's card has a blue border instead of the outline it had. Hovering a card darkens its line.

A permission prompt in the same panel stays a plain row, because Edwin did not want a box around it (TASK-0670).

## Risk scan

None applies.

## Verification

- `desktop/tests/project-cards.test.mjs`: the line, the corners, the gap and the open card's border are in the built stylesheet, and the old outline is not; 3 mutations each fail it.
- `desktop/tests/approval-card.test.mjs` still holds the permission prompt's plain row.
- Live harness at the panel's real width, with five project cards and a permission prompt.
- Desktop 352 passed.

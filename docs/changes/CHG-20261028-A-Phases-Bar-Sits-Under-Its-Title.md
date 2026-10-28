---
type: "[[change]]"
id: CHG-20261028-A-Phases-Bar-Sits-Under-Its-Title
title: "An active phase's bar sits under its title"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0749-A-Phases-Bar-Sits-Under-Its-Title]]"]
commit: "eced964"
pr: ""
impacts: ["desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# An active phase's bar sits under its title

## Summary

In the overview's left pane, each active phase's progress bar now starts under the phase's title instead of at the pane's left edge. It sits 2 px below the title, is 6 px tall with round ends, and each phase has 9 px of room below it. Before, the bar ran the full width, 4 px tall, and Edwin found it looked like a line between phases rather than part of one.

Edwin chose this from six options drawn with the real phases (option B, https://claude.ai/artifact/Ji7VXuwzQQMiV7DcaCEuJP). The row's parts are unchanged; a grid places them, so the bar's start follows the ID's real width.

## Risk scan

None applies: a layout change in the shell's own stylesheet.

## Verification

- `desktop/tests/phase-list.test.mjs`, "an active phase's bar starts under its title…": the grid, the bar's columns, the hint's columns, the bar's size, the room below, the folded lines untouched, and the row's parts in order.
- Drawn in the live harness beside option B.
- 8 mutations each fail a test.
- Desktop 364 passed; `tests/test_completed_work_ordering.py` 80 passed.

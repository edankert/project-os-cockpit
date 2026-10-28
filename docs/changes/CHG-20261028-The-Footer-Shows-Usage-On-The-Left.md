---
type: "[[change]]"
id: CHG-20261028-The-Footer-Shows-Usage-On-The-Left
title: "The footer shows usage on the left, and the project's server only when it is not ready"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0746-The-Footer-Shows-Usage-On-The-Left-And-The-Server-Only-When-It-Is-Not-Ready]]"]
commit: "09e5aaa"
pr: ""
impacts: ["desktop/src/renderer/index.html", "desktop/src/renderer/renderer.css", "desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes]]"]
---

# The footer shows usage on the left, and the project's server only when it is not ready

## Summary

The footer now starts with Claude's and Codex's usage bars at its left end. It no longer shows "● sidecar: ready · ~overview".

- The page address (`~overview`, or a note's file path) is gone, and so is the click that copied it. Edwin did not use it.
- The project's sidecar, the small server that draws its pages, shows on the right beside the theme buttons, only while it is not ready: "starting the project…" while it starts, "sidecar failed (reason)" or "sidecar exited (reason)" when it stops. When it is ready, or no project is open, it says nothing.

## Risk scan

None applies: a layout change in the shell's own footer.

## Verification

- `desktop/tests/account-budget.test.mjs`: the footer's order (usage, gap, sidecar, theme); no address and no code filling it; only the ready and idle states hidden; the three messages.
- Drawn in the live harness in the ready, starting and failed states.
- 5 mutations each fail a test.
- Desktop 361 passed.

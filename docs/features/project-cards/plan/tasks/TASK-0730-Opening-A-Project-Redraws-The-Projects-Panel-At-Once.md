---
type: "[[task]]"
id: TASK-0730
aliases: ["TASK-0730"]
title: "Opening a project redraws the Projects panel at once: its card gets the blue outline and moves to the top without waiting for the 30-second check"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'why does the project not immediately change (border and move to the top) when selected?'"
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0724-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]]"]
tests: []
---

# Opening a project redraws the Projects panel at once

When you open a project, its card in the Projects panel is meant to get the blue outline and move to the top (TASK-0724). Neither happened straight away. `openWorkspace` sets the project's `lastOpened` and redraws the workspace rail, but it never redraws the Projects panel. The panel caught up only when something else redrew it, or at the 30-second check (`tickTemperatures`). That check compares only which cards are shown and in what order. So when the opened project was already first, its outline could wait even longer than 30 seconds.

This is a defect in TASK-0724's own change, so it is fixed here rather than filed.

## Definition of Done

- [x] Opening a project redraws the Projects panel in the same step: the card has the blue outline and is first. *Evidence:* `openWorkspace` calls `paintAttention(attentionEntries())` after `activeId` and `lastOpened` are set, before waiting for the sidecar.
- [x] A project that fails to open does not keep the outline: the panel is redrawn after `activeId` is cleared. *Evidence:* the failure branch repaints after `activeId = null`.
- [x] Tests: a test that `openWorkspace` repaints the panel after `lastOpened` and `activeId` are set, and again on failure; a mutation removing the repaint fails it. *Evidence:* `project-cards.test.mjs`, 1 new test; 2 mutations, one per repaint, each fail it. Desktop 339 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261027-Opening-A-Project-Redraws-The-Projects-Panel-At-Once]].

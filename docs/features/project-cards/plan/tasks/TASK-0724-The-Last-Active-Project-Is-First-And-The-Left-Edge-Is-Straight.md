---
type: "[[task]]"
id: TASK-0724
aliases: ["TASK-0724"]
title: "The Projects panel lists the most recently active project first, and a card's red left edge is straight rather than curved"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27, after the restart, moving around the cockpit"
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The last active project is first, and the left edge is straight

Edwin, on the Projects panel:

- "Can we move the last active project to the top?" Today the panel sorts by kind first: a prompt or a turn waiting on a reply, then work not pushed, then the rest. Recency only breaks ties.
- "Not sure why we would have these roundy lines on the left of the project, maybe stick with square / lines instead?" The red line is `box-shadow: inset 3px` on a card with 6px rounded corners, so it bends at the top and bottom. It means the project's latest CI run failed.

## Definition of Done

- [x] The panel lists projects by when each was last active, the latest first. A project is active when you opened it (the workspace's `lastOpened`) and when its session last did something (the card's `ts`); the later of the two counts. A tie keeps today's order by kind. *Evidence:* `attentionEntries` sorts by `projectActiveMs` (`project-health.ts`) before the old rank; `openWorkspace` stamps the renderer's `lastOpened` so the opened project moves up at once.
- [x] The red left edge is a straight bar with square corners, the card's full height. *Evidence:* `.ws-attention-row.ci-failed` sets both left corner radii to 0 under the inset bar.
- [x] Renderer tests for the order, and the capability register's `shell.projects.panel` row says so. *Evidence:* `project-cards.test.mjs`, two new tests; 6 mutations each failed a test. Desktop 327 passed, pytest 2403 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261027-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]].

## Notes

- Whether the left edge should show every project's status, not only a failed CI run, is Edwin's to decide; it is asked alongside this task and not built here.


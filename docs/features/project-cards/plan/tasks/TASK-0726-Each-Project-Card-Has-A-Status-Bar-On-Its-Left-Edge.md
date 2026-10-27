---
type: "[[task]]"
id: TASK-0726
aliases: ["TASK-0726"]
title: "Each project card has a straight bar on its left edge for the project's status: red when something waits on you or failed, blue while a worker is at work, none when quiet; the round dot goes"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27, on the left edge: 'let's go with your suggested solution'"
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# Each project card has a status bar on its left edge

A project card had two marks on its left: a red line when its latest CI run failed, and a round dot for its session's state (blue working, green finished, pulsing red waiting on you). Neither was explained. Edwin agreed on 2026-10-27 to replace both with one bar.

**Undone the same day by [[TASK-0728]].** Edwin, seeing the bar: it tried to show two different things, both already on the card. The dot came back and the card has no coloured left edge.

## Definition of Done

- [x] Every card in the Projects panel has a straight bar on its left edge, its full height, with square corners, when its project has a status: *Evidence:* `projectStatusBar` in `project-health.ts` decides the tone; `buildAttentionRow` sets `status-red` or `status-blue`; both rules square the left corners. Blue is `--accent-focus`, not the open project's link blue. A live session's `busy` and `error` states count too.
  - **red** when something waits on you or failed: a held permission prompt, a session waiting on a reply, a failed CI run, or failing tests;
  - **blue** while a worker is at work;
  - **no bar** when the project is quiet.
- [x] Red wins over blue. The bar's tooltip says what it means, naming each reason. *Evidence:* the card's tooltip gains a line such as "Red: the latest CI run failed; tests are failing".
- [x] The round dot is gone from the project cards. *Evidence:* `buildAttentionRow` no longer makes `.ws-attention-dot`; the prompt rows keep theirs.
- [x] Renderer tests for each colour, the tooltip and the dot's absence; the capability register's `shell.projects.panel` row says so. *Evidence:* `project-cards.test.mjs`, a new test for every reason and the dot's absence, and the two edge tests moved to the bar; 11 mutations each failed a test. Desktop 329 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261027-Each-Project-Card-Has-A-Status-Bar-On-Its-Left-Edge]].


---
type: "[[task]]"
id: TASK-0726
aliases: ["TASK-0726"]
title: "Each project card has a straight bar on its left edge for the project's status: red when something waits on you or failed, blue while a worker is at work, none when quiet; the round dot goes"
status: doing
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

## Definition of Done

- [ ] Every card in the Projects panel has a straight bar on its left edge, its full height, with square corners, when its project has a status:
  - **red** when something waits on you or failed: a held permission prompt, a session waiting on a reply, a failed CI run, or failing tests;
  - **blue** while a worker is at work;
  - **no bar** when the project is quiet.
- [ ] Red wins over blue. The bar's tooltip says what it means, naming each reason.
- [ ] The round dot is gone from the project cards.
- [ ] Renderer tests for each colour, the tooltip and the dot's absence; the capability register's `shell.projects.panel` row says so.


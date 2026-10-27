---
type: "[[task]]"
id: TASK-0728
aliases: ["TASK-0728"]
title: "The project cards lose the left-edge bar, the failed-CI line with it, and get the round state dot back"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'I also think we should remove the bar for the projects and bring back the dot, since it is trying to show 2 different things and this information is already shown in the card'"
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The project cards lose the left bar and get the dot back

TASK-0726 replaced the round dot and the failed-CI line with one status bar. Edwin, seeing it: the bar tries to show two different things, and what it shows is already on the card. A failed CI run is the red ✕ in the card's health line; a worker at work is in its summary line; a prompt waiting is its own red row.

## Definition of Done

- [x] No project card has a coloured bar on its left edge: not the status bar, and not the failed-CI line TASK-0715 drew. *Evidence:* TASK-0726's code change (ab59c11) reversed on the code files; the `ci-failed` class and rule removed too.
- [x] The round dot is back, coloured by the session's live state as before TASK-0726. *Evidence:* `buildAttentionRow` appends `.ws-attention-dot` again, coloured by the row's `agent-*` class as before.
- [x] The open project keeps its blue outline. The last-active order (TASK-0724) is unchanged. *Evidence:* `is-open` unchanged; `projectActiveMs` and the sort unchanged.
- [x] Tests updated; the capability register's `shell.projects.panel` row says so. *Evidence:* `project-cards.test.mjs`: no edge class, the dot present, and no stylesheet rule drawing an inset edge; 3 mutations each failed a test. Desktop 332 passed. Register: a later dated line on `shell.projects.panel`; [[CHG-20261027-The-Project-Cards-Lose-The-Left-Bar-And-Get-The-Dot-Back]].


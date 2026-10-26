---
type: "[[task]]"
id: TASK-0711
aliases: ["TASK-0711"]
title: "The overview's centre shows where the workers are: the squares of each phase a worker is on, one row each, with each worker's ring on its item"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: ["[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]", "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]"]
blocks: ["[[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature]]"]
related: []
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# The overview's centre shows where the workers are: the squares of each phase a worker is on, one row each, with each worker's ring on its item

The second centre section: each phase a worker is on as a row of squares, so Edwin sees how far the phase has got and who is where.

## Definition of Done

- [ ] One row per phase a worker is on: the phase ID and title, then one square per item, filled by the item's status, using TASK-0705's square.
- [ ] Each worker's ring sits on the item it is on now. A worker has at most one ring.
- [ ] Clicking a phase in the left pane (TASK-0709) adds its row; clicking it again removes it, unless a worker is on it.
- [ ] A project with no phase notes shows the workers' notes as squares without a phase row (FEAT-0168, criterion 10).
- [ ] Renderer tests: rows for phases with workers; rings on the right squares; a row added by a click; the no-phase case.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.pages.overview` row extended, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

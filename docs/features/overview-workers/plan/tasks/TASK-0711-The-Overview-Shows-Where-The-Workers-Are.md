---
type: "[[task]]"
id: TASK-0711
aliases: ["TASK-0711"]
title: "The overview's centre shows where the workers are: the squares of each phase a worker is on, one row each, with each worker's ring on its item"
status: done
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

- [x] One row per phase a worker is on: the phase ID and title, then one square per item, filled by the item's status, using TASK-0705's square. *Evidence:* `whereRows` in the new `where-workers.ts` and `buildWhereWorkers` in `renderer.ts`. The squares come from the stats payload's phases, each feature followed by its tasks and then the phase's loose notes, drawn by `makePhaseSquare`, the same square the worker cards use. The count is the phase's tasks done out of all. The rows sit on a grid with fixed columns, so every row's squares start at the same point. `desktop/tests/where-workers.test.mjs`, "one row per phase a worker is on"; screenshot against the built stylesheet.
- [x] Each worker's ring sits on the item it is on now. A worker has at most one ring. *Evidence:* a square is ringed when a worker's `on` is its ID, in that worker's colour. When two workers are on one note it carries one ring, in the first worker's colour, and its hover names both. `desktop/tests/where-workers.test.mjs`, "each worker's ring sits on the note it is on".
- [x] Clicking a phase in the left pane (TASK-0709) adds its row; clicking it again removes it, unless a worker is on it. *Evidence:* `togglePhaseRow` and `toggleShownPhase`. The phase's line in the left pane is shaded while its row is shown. **Assumption:** on the project overview a click now only adds or removes the row. Before this task it also opened the phase's page, and that page is now opened from the phase's ID in the row. On any other page the click still opens the phase's page. The rows added by clicks are kept until the app restarts, not saved. `desktop/tests/where-workers.test.mjs`, "a click on a phase in the left pane adds its row"; `desktop/tests/phase-list.test.mjs`, two click tests.
- [x] A project with no phase notes shows the workers' notes as squares without a phase row (FEAT-0168, criterion 10). *Evidence:* with no `PHASE-*` in the payload, one row without a phase ID or title holds every worker's squares, each note once. `desktop/tests/where-workers.test.mjs`, "a project with no phase notes".
- [x] Renderer tests: rows for phases with workers; rings on the right squares; a row added by a click; the no-phase case. *Evidence:* `desktop/tests/where-workers.test.mjs`, 5 tests. Desktop 298 passed; pytest 2392 passed, 17 skipped. 28 mutations each failed a test; two survived the first run (a phase's loose notes, and the redraw call) and the tests were tightened until they failed.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.pages.overview` row extended, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* a dated line on the `shell.pages.overview` row and on `shell.overview.phase-list`, and a log line; [[CHG-20261027-The-Overview-Shows-Where-The-Workers-Are]].

---
type: "[[task]]"
id: TASK-0709
aliases: ["TASK-0709"]
title: "On the overview, the top of the left pane lists each active phase in two lines with its workers' dots and its progress, then folded Planned and Completed lines"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "M"
due: ""
depends: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]"]
blocks: ["[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]", "[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]"]
related: []
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# On the overview, the top of the left pane lists each active phase in two lines with its workers' dots and its progress, then folded Planned and Completed lines

The phases move to the left pane on the overview. FEAT-0165's TASK-0698 then draws the waiting items under them. Needs no answer from Edwin.

## Definition of Done

- [x] On the overview, the top of the left pane shows each active phase in two lines: the ID in its type's colour, the title and a dot for each worker on the phase; then a progress bar and the percentage done. *Evidence:* `buildPhaseListRow` in `renderer.ts`, from `phaseListModel` in the new `phase-list.ts`. The percentage is the phase's items done out of all its items, the stats payload's `tasks`. `desktop/tests/phase-list.test.mjs`, "each active phase is drawn in two lines, with its dots and its hint"; a screenshot against the built stylesheet matched plate 1.
- [x] A worker is on a phase when the note it works on now belongs to it (FEAT-0168, decision 2). The dots use the workers' colours from TASK-0703. *Evidence:* the sidecar's `enrich_workers` adds `on.phase` (the note's `phase:`, else its parent's, or the note itself when it is a phase); `workerCards` carries it as `phase` beside the worker's colour. A finished agent gets no dot. Tests: `tests/test_worker_squares.py`, "on names the phase the note belongs to"; `desktop/tests/phase-list.test.mjs`, "a worker on a phase has a dot there…" and "each worker card carries the phase its note belongs to".
- [x] A phase with one or two items left adds "N item(s) left · close out"; an active phase with every item resolved says "close out". *Evidence:* `phaseHint`; `desktop/tests/phase-list.test.mjs`, "one or two items left says so, and none left says close out". A planned phase never gets the hint.
- [x] A folded Planned line and a folded Completed line, each with today's open/close arrow, an uppercase name and a count. Opened, Planned lists every planned phase. *Evidence:* `buildPhaseListFold`, a `<details>` whose summary has the cards' `▸`, the name in uppercase and the number of phases. Completed rows say "✓ N" items. Each line's open state is kept in local storage. `desktop/tests/phase-list.test.mjs`, "Planned and Completed are folded lines…". A phase is placed by its status alone, so an active phase with every item done stays above the lines and says "close out".
- [x] Clicking a phase raises an event the centre can use (TASK-0711 adds its row). *Evidence:* `cockpit:phase-click` on `document`, with `detail.id`; `desktop/tests/phase-list.test.mjs`, "a click on a phase raises cockpit:phase-click…". The click also still opens the phase's overview (`~overview/<PHASE>`), as the scope pane's rows did; TASK-0711 decides whether its row replaces that.
- [x] On every other page the top of the left pane is today's navigator. *Evidence:* only `loadWsNav`'s overview branch reaches `loadOverviewScopePane`, and `renderOverviewScopePane` returns on any other page; `desktop/tests/phase-list.test.mjs`, "a project with no phases draws no headings, and no other page is touched".
- [x] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue. *Evidence:* every phase ID is `nav-id mono ov-typed` with `data-type="phase"`; `tests/test_completed_work_ordering.py`, "the scope row carries its phase id", rewritten for `buildPhaseListRow`.
- [x] Renderer tests: two lines per active phase; worker dots; the hint; the folded lines and their counts; the navigator unchanged on other pages. *Evidence:* `desktop/tests/phase-list.test.mjs`, 9 tests running the built code. Desktop 276 passed; pytest 2390 passed, 16 skipped. 21 mutations each failed a test, among them a finished worker's dot, the hint at three items, no "close out", completed by counts rather than status, the bar on line one, the ID not typed, no event, the folds open, the pane on any page, and the sidecar ignoring the parent's phase. Three source tests that pinned the old scope pane now pin the list.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the overview's phase list in the left pane, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* the new `shell.overview.phase-list` row, dated lines on `api.read.state` and `shell.state.local`, and a log line; [[CHG-20261027-The-Overviews-Left-Pane-Lists-The-Active-Phases]].

## Steps

- [x] Read how the left pane's top swaps by page, and the stats payload's phases.

## Notes

- This takes over from FEAT-0164's TASK-0694, which is superseded.

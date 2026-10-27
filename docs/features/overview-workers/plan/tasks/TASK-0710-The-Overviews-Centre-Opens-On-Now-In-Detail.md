---
type: "[[task]]"
id: TASK-0710
aliases: ["TASK-0710"]
title: "The overview's centre opens on Now, in detail, one card per worker with its note and its feature's tasks as a checklist, and the counters, the focus card, the phase section and the long commit lines leave"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "M"
due: ""
depends: ["[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"]
blocks: ["[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]"]
related: []
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# The overview's centre opens on Now, in detail, one card per worker with its note and its feature's tasks as a checklist, and the counters, the focus card, the phase section and the long commit lines leave

The overview's centre is cleared of the lifetime facts and starts with what each worker is doing. Builds FEAT-0168 open question 1's default (the digest and the history tile leave too) unless Edwin says otherwise.

## Definition of Done

- [x] The six lifetime counters, the static focus card (`buildFocusBand`), the phase section (`buildPhaseSection`) and the long commit lines are removed from the overview, with their tests and any CSS nothing else uses. *Evidence:* `buildStatTiles`, `buildFocusBand`, `buildPhaseSection`, `buildHistoryTile` and the phase-less `buildNowBoard` are removed, with 15 helpers only they reached and 44 CSS rules. The repo's dead-code check (`test_the_renderer_has_no_unreachable_top_level_function`) found seven of those helpers. Tests that pinned the old sections were retired or repointed: four stat-tile tests become `test_the_stat_tiles_are_gone_from_the_overview`; three phase-row tests and the open-by-default truth table go; the DES-0004 header test and the phase ID test now check the phase list. TST-0054, the stat-tile acceptance check, is `retired`. `desktop/tests/now-detail.test.mjs`, "the counters, the focus card, the phase section, the Now board and the History tile are gone".
- [x] Unless Edwin answers FEAT-0168 open question 1 otherwise, the Since you looked digest and the history tile leave the overview too; the History page stays. *Evidence:* the History tile left; the History page keeps the commits, the Push button and the contribution grid. *(Amended 2026-10-27: the Since you looked digest stays for now. Its Caught up button is the only thing that moves the "since you looked" mark the project cards read, and no task in DES-0017's build takes it over. Removing it would leave every since-line growing for good. FEAT-0168 open question 1 now asks Edwin where Caught up should live.)*
- [x] Now, in detail: one card per worker that has an item, headed by the worker's dot and name and the note it works on, then the note's title, then the tasks of the worker's feature as a checklist: one row per task with its square, ID and title, the worker's own item ringed, using TASK-0705's squares and its `squares` payload. While a permission prompt is held for the worker, its item's row says so in red (FEAT-0167, decision 7). *Evidence:* `nowDetailCards` in the new `now-detail.ts` and `buildNowDetail` in `renderer.ts`. The rows are each worker card's `squares` and its ring (`buildWorkerSquare`). The sidecar's `on` now carries the note's `title` and `rel` for the card's head. A held prompt is said in red on the own item's row, or on the title line when the worker is on its feature and no row is its own. `desktop/tests/now-detail.test.mjs`, three tests; `tests/test_worker_squares.py`, "on names the note's title and path".
- [x] Side by side when they fit; stacked at a narrow centre (about 430 px at a 1100 px window). *Evidence:* `.nd-cards` is `repeat(auto-fill, minmax(300px, 1fr))` with a 12px gap: two cards need 612px, so they stack in a 430px centre and sit side by side in a 760px one. `desktop/tests/now-detail.test.mjs`, "the cards sit side by side when two fit and stack at a narrow centre"; screenshot against the built stylesheet.
- [x] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue. *Evidence:* the head's ID and each row's ID are `nav-id ov-typed` with the note's type; `desktop/tests/now-detail.test.mjs` asserts no link class.
- [x] Renderer tests: the removed sections absent; one card per worker with an item; the checklist; the red blocked entry; stacking at a narrow width. *Evidence:* `desktop/tests/now-detail.test.mjs`, 7 tests. Desktop 292 passed; pytest 2392 passed, 17 skipped (TST-0054 is now skipped as retired). 20 mutations each failed a test, among them a finished agent's card, the ring on no row, the held text on every row or never on the title, the count, a redraw on the clock, the old sections back, the digest gone, an untyped ID, dead clicks, a grid that never stacks, and the sidecar without the title.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.pages.overview` row rewritten for the new centre, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* the `shell.pages.overview` row rewritten for the new centre, a log line; [[CHG-20261027-The-Overviews-Centre-Opens-On-Now-In-Detail]].

## Steps

- [x] Read `renderProjectOverview` top to bottom and list each section it builds before removing any.

## Notes

- This takes over from FEAT-0164's TASK-0695, which is superseded.
- REQ-0022's criteria cite the focus band and stat tiles; the change note says they no longer exist.

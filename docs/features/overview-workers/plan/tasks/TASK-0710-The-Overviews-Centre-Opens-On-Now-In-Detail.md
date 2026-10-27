---
type: "[[task]]"
id: TASK-0710
aliases: ["TASK-0710"]
title: "The overview's centre opens on Now, in detail, one card per worker with its note and its feature's tasks as a checklist, and the counters, the focus card, the phase section and the long commit lines leave"
status: backlog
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

- [ ] The six lifetime counters, the static focus card (`buildFocusBand`), the phase section (`buildPhaseSection`) and the long commit lines are removed from the overview, with their tests and any CSS nothing else uses.
- [ ] Unless Edwin answers FEAT-0168 open question 1 otherwise, the Since you looked digest and the history tile leave the overview too; the History page stays.
- [ ] Now, in detail: one card per worker that has an item, headed by the worker's dot and name and the note it works on, then the note's title, then the tasks of the worker's feature as a checklist: one row per task with its square, ID and title, the worker's own item ringed, using TASK-0705's squares and its `squares` payload. While a permission prompt is held for the worker, its item's row says so in red (FEAT-0167, decision 7).
- [ ] Side by side when they fit; stacked at a narrow centre (about 430 px at a 1100 px window).
- [ ] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue.
- [ ] Renderer tests: the removed sections absent; one card per worker with an item; the checklist; the red blocked entry; stacking at a narrow width.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.pages.overview` row rewritten for the new centre, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read `renderProjectOverview` top to bottom and list each section it builds before removing any.

## Notes

- This takes over from FEAT-0164's TASK-0695, which is superseded.
- REQ-0022's criteria cite the focus band and stat tiles; the change note says they no longer exist.

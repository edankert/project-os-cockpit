---
type: "[[task]]"
id: TASK-0705
aliases: ["TASK-0705"]
title: "A worker card's third line draws its to-do list as squares, or the notes it touched as green squares when it has no list, with one square drawing that the overview reuses"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "M"
due: ""
depends: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]", "[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]"]
blocks: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]", "[[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]", "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]"]
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# A worker card's third line draws its to-do list as squares, or the notes it touched as green squares when it has no list, with one square drawing that the overview reuses

The squares arrive: one drawing for an item as a square, used first by the worker card's third line, and later by the context fold and the overview.

## Definition of Done

- [ ] One square drawing, used everywhere a square appears: fill green for done, blue for in progress (`doing`), hollow for not started, red for waiting on you; an optional ring in a worker's colour; hover names the item; a click opens its note when it has one.
- [ ] Line 3 of each card draws the worker's to-do list as squares in order. The entry blocked on a held permission prompt is red.
- [ ] A worker without a to-do list, a Codex worker among them, shows the notes it touched, in order, all green.
- [ ] The squares follow the list within a few seconds of a task tool call.
- [ ] Renderer tests: each fill; the ring; hover text; the fallback; a red entry for a held prompt.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets the worker-cards row extended with the to-do squares, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Look at today's phase squares in the overview, whose colour code DES-0017 keeps, before writing the drawing.
- [ ] Put the drawing where the overview and the context can import it.

## Notes

- DES-0017, "The squares": these are the only two meanings of a square, a note's status or a to-do entry's state.

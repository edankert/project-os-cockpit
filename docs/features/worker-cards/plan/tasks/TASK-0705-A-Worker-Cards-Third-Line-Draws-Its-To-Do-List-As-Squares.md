---
type: "[[task]]"
id: TASK-0705
aliases: ["TASK-0705"]
title: "A worker card's third line draws its to-do list as squares, or the notes it touched when it has no list, reusing the overview's square"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "M"
due: ""
depends: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]", "[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]"]
blocks: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]", "[[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]", "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]"]
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# A worker card's third line draws its to-do list as squares, or the notes it touched when it has no list, reusing the overview's square

The squares arrive: one drawing for an item as a square, used first by the worker card's third line, and later by the context fold and the overview.

## Definition of Done

- [ ] The square is the overview's own, reused rather than redrawn: `makePhaseSquare` and `.ov-phase-sq` ([[DES-0004-Attention-In-The-Squares|DES-0004]]). Colour is the item's type; solid is done, an inverted pulsing fill is in progress (`doing`), hollow is not started; the corner dot is waiting on you; 9 px for an item, 12 px for a feature. No second colour code (FEAT-0167, decision 6). Added to it: an optional ring in a worker's colour; hover names the item; a click opens its note when it has one.
- [ ] Line 3 of each card draws the worker's to-do list as squares in order. The entry blocked on a held permission prompt gets the corner dot.
- [ ] A worker without a to-do list, a Codex worker among them, shows the notes it touched, in order, each drawn by its status as on the overview.
- [ ] The squares follow the list within a few seconds of a task tool call.
- [ ] Renderer tests: each fill and the type colour, matching the overview's square for the same item; the ring; hover text; the fallback; the corner dot for a held prompt.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets the worker-cards row extended with the to-do squares, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Reuse today's phase square in the overview. Move `makePhaseSquare`'s drawing where the cards, the context and the overview can all call it, without changing how the overview looks.
- [ ] Check the worker ring against DES-0004's reduced-motion mark for `doing`, which is also an outline, so the two cannot be confused.

## Notes

- DES-0017, "The squares": these are the only two meanings of a square, a note's status or a to-do entry's state.

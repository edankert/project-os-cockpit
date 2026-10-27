---
type: "[[task]]"
id: TASK-0705
aliases: ["TASK-0705"]
title: "A worker card's third line draws the tasks of the worker's feature as squares, the worker's own item ringed, with the overview's square, and the sidecar names the note each worker is on"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source:
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
  - "Edwin 2026-10-27: 'We don't want the claude todo list but can we create a to-do list ourselves either inferring it from the tasks in the feature and features in the phase or create a separate one?', then 'yes, go ahead with A and the three steps'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "M"
due: ""
depends: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]"]
blocks: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]", "[[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]", "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]"]
related: ["[[TASK-0720-The-Sidecar-Stops-Reading-Claudes-To-Do-List]]", "[[TASK-0691]]"]
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# A worker card's third line draws the tasks of the worker's feature as squares

Line 3 of each worker card shows the tasks of the feature the worker is on, one square per task, with the worker's own item ringed in its colour. The list comes from the notes, not from Claude Code's to-do tools (FEAT-0167, decision 7). The square is the one the overview draws today (decision 6).

*(Rewritten 2026-10-27. This task first drew the worker's Claude Code to-do list, which TASK-0704 read. Edwin chose to infer the list from the notes instead, TASK-0720 removed the reader, and this task no longer depends on TASK-0704.)*

## Definition of Done

**The sidecar:**

- [ ] Each worker in the session payload carries `on`: the note it is on, as `{id, type}`, or nothing. It follows the Now item's rule (`now_trail.py`, TASK-0691), applied to that worker's own tickets: the ticket it last wrote or created that is not at a terminal status, else the one it last wrote or created. A worker that wrote or created none is on the ticket it read most. A change note is never the note a worker is on.
- [ ] Each worker carries `squares`: the items line 3 draws, in the same shape as the overview's phase items (`id`, `title`, `rel`, `status`, `bucket`, `state`, `type`, `attn`), built by the same code that builds them for the overview. That code is `_slim` inside `cockpit.py`'s stats payload, lifted to where both can call it, without changing the overview's payload.
  - A worker on a task gets the tasks of its feature, in the feature's `tasks:` order.
  - A worker on a feature gets that feature's tasks. A task note the planner writes appears within a few seconds, when the index sees the file.
  - A worker on an item with no feature, such as an issue, gets its phase's features and its items with no feature, as the overview's phase row groups them.
  - A worker on no note gets no `squares`.
- [ ] Main's `on` equals the Now item's `now` whenever both exist, so the card and the context's first line can never name different notes.

**The card:**

- [ ] The square is the overview's own, reused rather than redrawn: `makePhaseSquare` and `.ov-phase-sq` ([[DES-0004-Attention-In-The-Squares|DES-0004]]). Colour is the note's type; solid is done, an inverted pulsing fill is in progress (`doing`), hollow is not started, and DES-0004's other marks keep their meaning; the corner dot is the note waiting on a person; 9 px for an item, 12 px for a feature. No second colour code (decision 6).
- [ ] Added to it, and only here: a ring in the worker's colour on the worker's own item. Hover names the note; a click opens it.
- [ ] Line 3 draws each worker's `squares` in order. A worker with none leaves line 3 empty.
- [ ] Renderer tests: a square on a card matches the overview's square for the same note; the ring on the worker's own item and nowhere else; hover text; a click opening the note; the empty line.
- [ ] Python tests: `on` for main and for an agent, from writes, from creates and from reads only; `squares` for a worker on a task, on a feature, on an issue in a phase and on nothing; a task note added mid-session appearing; main's `on` equal to `now`. A mutation that gives every worker main's note fails one.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets the worker-cards row extended with line 3, and `api.read.state` a dated line for `on` and `squares`, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read `now_trail.py`'s `_choose` and `trail`, and `cockpit.py`'s `_slim`, `_square_state` and `_needs_human`, before writing anything.
- [ ] Reuse today's phase square in the overview. Move `makePhaseSquare`'s drawing where the cards, the context and the overview can all call it, without changing how the overview looks.
- [ ] Check the worker ring against DES-0004's reduced-motion mark for `doing`, which is also an outline, so the two cannot be confused.

## Notes

- A square has one meaning: a note's status (DES-0017, "The squares", as amended 2026-10-27).
- A permission prompt held for a worker is shown by line 2 in red and the card's red outline (TASK-0703). It does not add a corner dot to a square, because the corner dot already means the note itself waits on a person.
- Steps inside one task do not show. If Edwin later wants them, project-os would need a rule to tick a task's Steps as each one is done. That is an upstream proposal, not this task.

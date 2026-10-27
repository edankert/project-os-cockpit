---
type: "[[change]]"
id: CHG-20261027-A-Worker-Cards-Third-Line-Shows-The-Tasks-Of-Its-Feature
title: "A worker card's third line shows the tasks of the worker's feature as the overview's squares, its own note ringed"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "32233a5"
pr: ""
impacts: ["src/project_os_cockpit/cockpit.py", "src/project_os_cockpit/now_trail.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/worker-cards.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-Each-Worker-Has-A-Card-In-The-Right-Pane-And-The-Band-Above-The-Terminal-Is-Gone]]", "[[CHG-20261027-The-Sidecar-Stops-Reading-Claudes-To-Do-List]]"]
---

# A worker card's third line shows the tasks of the worker's feature

## Summary

Line 3 of each worker card in the right pane now shows the tasks of the feature that worker is on, one square per task. The squares are the overview's own: the same colours, fills, corner dot and sizes (DES-0004). The note the worker is on has a round ring in the worker's colour. Hovering a square names its note, and a click opens it.

The list comes from the notes, not from Claude Code's to-do list. Edwin chose this on 2026-10-27 (FEAT-0167, decision 7).

## What a person sees

- **A worker on a task or a feature** sees that feature's tasks, in the order of the feature's `tasks:` list. A task the list leaves out comes after, by ID.
- **A worker on an issue or another note with no feature** sees the features of the note's phase, then the phase's items that belong to no feature. These are the same squares, in the same order, as the overview's row for that phase.
- **A worker on a note with neither a feature nor a phase** sees that note alone.
- **A worker on no note** has no line 3.
- **A square follows its note.** When any note changes on disk, the cockpit re-reads the session and redraws the cards, so a task the planner writes appears without waiting for the next tool call.
- **The ring** is round and sits 4 px out. The overview's mark for "in progress" when motion is turned off is a square outline 1.5 px out in the type's colour, so the two cannot be mistaken for each other.

## Which note a worker is on

- **Main** is on the Now item, the note the context's first line names. The card and the context can never disagree.
- **An agent** is on the note it last wrote or created that is not finished. If every note it wrote is finished, it is on the one it wrote last. An agent that wrote nothing, such as a reviewer or an Explore agent, is on the note it read most. A change note never counts.

## The sidecar

- `/api/cockpit/state` gives the live session, each running agent and each agent that just stopped two new keys. `on` is `{id, type}`, the note that worker is on. `squares` is line 3, in the overview's phase-item shape (`id`, `title`, `rel`, `status`, `bucket`, `state`, `type`, `attn`, and `severity` for an issue). A worker on no note has neither key.
- The code that builds the overview's squares moved out of `stats_payload` into `cockpit.PhaseSquares`, and both callers use it. The overview's payload is unchanged.
- `/api/cockpit/sessions` does not carry the new keys, for the same reason it does not carry `now`: they cost index lookups per session, and nothing reading that list needs them.

## Who notices

- **Edwin** sees line 3 fill on every card.
- **Deck** tracks this through the capability register: `shell.agents.worker-cards` and `api.read.state` each gain a dated line.

## Verification

- `tests/test_worker_squares.py`, 11 tests: the note each worker is on, for main and for an agent, from writes and from reads; the squares on a task, on a feature, on an issue in a phase, on a note with no feature or phase, and on nothing; each square equal to the overview's square for the same note; a task note added mid-session; and `/api/cockpit/state` serving both keys. pytest: 2366 passed, 16 skipped.
- `desktop/tests/worker-cards.test.mjs` gained five tests: the cards carry the squares and the note; a card square matches the overview square; the ring and its hover text on the worker's own note only; a click opening the note without selecting the card; and a changed note redrawing the cards. 260 desktop tests passed.
- Mutation check: 12 sidecar mutations and 11 renderer mutations each failed a test. Among them: every worker given main's note; reads chosen by latest instead of most; the `tasks:` order ignored; the phase fallback removed; the corner dot dropped; the ring on every square; the ring in the type colour; and no refresh on a note change.
- On this repo's own notes, a worker on TASK-0705 gets FEAT-0167's six tasks, with TASK-0705 in progress, in 4 ms.

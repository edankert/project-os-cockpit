---
type: "[[task]]"
id: TASK-0703
aliases: ["TASK-0703"]
title: "Each worker gets a card under the context in the right pane, with its meters, what it is doing now and the notes it touched last, and the band above the terminal goes"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "L"
due: ""
depends: ["[[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is]]"]
blocks: ["[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]"]
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# Each worker gets a card under the context in the right pane, with its meters, what it is doing now and the notes it touched last, and the band above the terminal goes

The worker cards appear below the context, drawn from data the sidecar already serves, and the band above the terminal is removed in the same change so no worker shows twice. **Waits on FEAT-0167 open question 2**: whether Edwin runs TST-0099 and TST-0098 on the band first.

## Definition of Done

- [ ] One card per worker below the context, main first, then agents in start order, the same on every page.
- [ ] Line 1: a context ring for how full the context window is, the name, the model and the cost so far, from the meters ([[TASK-0700]]).
- [ ] Line 2: what the worker does now and for how long, for example "Editing FEAT-0163 · 2 min". With a permission prompt held for the worker: "Waiting for your permission · <tool>" in red, and a red outline on the card.
- [ ] Line 3 is left empty for TASK-0705.
- [ ] Line 4: the two or three notes touched last, each with an icon for read, edited or created, the ID, the title and the age. Clicking a row opens the note.
- [ ] Each worker has one colour (main blue, planner orange, Explore purple, independent reviewer teal; other types from a fixed list of further tokens in start order), defined once and used by the card's ring.
- [ ] On the overview, clicking a card selects it, and TASK-0702's context shows that worker's note.
- [ ] The band above the terminal (`#now-band`) and its layout code are removed; the terminal sits directly under the centre. Whatever of `now-band.ts` the cards reuse is kept; the rest goes with its tests.
- [ ] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue.
- [ ] Renderer tests: card order; each line's content from a fixture state; the red line and outline for a held prompt; the click switching the context on the overview; the band absent.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a new row for the worker cards, and the band's rows marked retired with this change note, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read `now-band.ts` and the `#now-band` layout code in `renderer.ts`; list what moves to the card.
- [ ] Draw the card from `/api/cockpit/state`; redraw on the same session events the band redraws on.
- [ ] Remove the band and its CSS; check the terminal's height fills the space.

## Notes

- The to-do squares are TASK-0705, the fade and the dashed next card TASK-0707.
- FEAT-0162's and FEAT-0163's checks TST-0098 and TST-0099 tested the band. Edwin retired both on 2026-10-26 ("retire the band tests"), which answers FEAT-0167 open question 2, so nothing blocks this task.

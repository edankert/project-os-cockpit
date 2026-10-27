---
type: "[[task]]"
id: TASK-0703
aliases: ["TASK-0703"]
title: "Each worker gets a card under the context in the right pane, with its meters, what it is doing now and the notes it touched last, and the band above the terminal goes"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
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

The worker cards appear below the context, drawn from data the sidecar already serves, and the band above the terminal is removed in the same change so no worker shows twice. Done 2026-10-27: [[CHG-20261027-Each-Worker-Has-A-Card-In-The-Right-Pane-And-The-Band-Above-The-Terminal-Is-Gone]].

## Definition of Done

- [x] One card per worker below the context, main first, then agents in start order, the same on every page. **Done:** `workerCards` in `worker-cards.ts`; test 'main comes first, then the running agents…'. Seen on the overview and on FEAT-0167.
- [x] Line 1: a context ring for how full the context window is, the name, the model and the cost so far, from the meters ([[TASK-0700]]). **Done:** `buildContextRing` and `buildWorkerCard`; test 'line 1: the ring for the context…'. Main's cost is the statusline's, an agent's carries `~`.
- [x] Line 2: what the worker does now and for how long, for example "Editing FEAT-0163 · 2 min". With a permission prompt held for the worker: "Waiting for your permission · <tool>" in red, and a red outline on the card. **Done:** `doingLine` and `callText`; tests 'line 2…' and 'a held permission prompt makes line 2 red and outlines the card'. Approvals redraw the cards (`setApprovals`).
- [x] Line 3 is left empty for TASK-0705. **Done:** an empty, hidden `.wk-card-todo` between lines 2 and 4; test 'line 3 is left empty…'.
- [x] Line 4: the two or three notes touched last, each with an icon for read, edited or created, the ID, the title and the age. Clicking a row opens the note. **Done:** `noteRows` (three, newest first) and `buildWorkerNoteRow`; same test.
- [x] Each worker has one colour (main blue, planner orange, Explore purple, independent reviewer teal; other types from a fixed list of further tokens in start order), defined once and used by the card's ring. **Done:** `workerColours`, `--worker-other-1..4` and the `[data-colour]` rules; test 'each worker has one colour…'. The context's dot uses `workerColourFor`.
- [x] On the overview, clicking a card selects it, and TASK-0702's context shows that worker's note. **Done:** `selectWorkerCard` sets `contextSelection` and reloads the context; works on any page with no note open. Test 'a click on a card switches the context…'; seen with the planner's card selected.
- [x] The band above the terminal (`#now-band`) and its layout code are removed; the terminal sits directly under the centre. Whatever of `now-band.ts` the cards reuse is kept; the rest goes with its tests. **Done:** `#now-band`, `now-band.ts`, `now-band.test.mjs` and the band's CSS removed; the queue chip, `undocumented` and Session details ▾ moved under the cards. Test 'the band above the terminal is gone…'.
- [x] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue. **Done:** `nav-id mono ov-typed` with `contextTypeForId`, through `shortNoteId`; test 'every note ID on a card…'.
- [x] Renderer tests: card order; each line's content from a fixture state; the red line and outline for a held prompt; the click switching the context on the overview; the band absent. **Done:** `desktop/tests/worker-cards.test.mjs`, ten tests; seven mutations each failed one. Desktop 255 passed; Python 2355 passed, 16 skipped.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a new row for the worker cards, and the band's rows marked retired with this change note, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). **Done:** `shell.agents.worker-cards` new, `shell.agents.strip` retired, `shell.agents.project-row` dated, with [[CHG-20261027-Each-Worker-Has-A-Card-In-The-Right-Pane-And-The-Band-Above-The-Terminal-Is-Gone]].

## Steps

- [x] Read `now-band.ts` and the `#now-band` layout code in `renderer.ts`; list what moves to the card. **Done:** what moved is listed in the change note, 'What went'.
- [x] Draw the card from `/api/cockpit/state`; redraw on the same session events the band redraws on. **Done:** `drawWorkerCards` runs from `showWorkerCards` on every state refresh, on approvals, on navigation and every 30 s for the durations.
- [x] Remove the band and its CSS; check the terminal's height fills the space. **Done:** the terminal pane follows the hidden details panel directly; nothing else sat between the centre and the terminal.

## Notes

- The to-do squares are TASK-0705, the fade and the dashed next card TASK-0707.
- FEAT-0162's and FEAT-0163's checks TST-0098 and TST-0099 tested the band. Edwin retired both on 2026-10-26 ("retire the band tests"), which answers FEAT-0167 open question 2, so nothing blocks this task.
- Decided while building (2026-10-27): the band's queue chip, `undocumented` chip and ▾ session panel are not in DES-0017. They moved under the cards rather than going, since the queue chip is the dispatch queue's only handle and the panel is where the session's work, files and the validator's live errors are listed together. The cache gets a word on line 1 only when it is not warm.

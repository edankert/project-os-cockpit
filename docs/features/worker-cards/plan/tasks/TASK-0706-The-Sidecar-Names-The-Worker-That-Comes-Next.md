---
type: "[[task]]"
id: TASK-0706
aliases: ["TASK-0706"]
title: "The sidecar names the worker that comes next from the focus item's lifecycle, with what it will do and what it waits for, and serves it on /api/cockpit/state"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]"]
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# The sidecar names the worker that comes next from the focus item's lifecycle, with what it will do and what it waits for, and serves it on /api/cockpit/state

New data: the worker that comes next. One rule for now (FEAT-0167, decision 4): a feature in focus waiting for review gets the independent reviewer. Python only. Open question 1 on FEAT-0167 may add rules; build the one rule without waiting.

## Definition of Done

- [ ] A function that, given the focus item and the notes, returns the next worker or none: its type, its colour key, the note it will work on, what it will do, and what it waits for.
- [ ] The rule: a focus feature at `review`, or whose tasks are all done and whose review verdict is empty, gives the independent reviewer, "Reviews <FEAT>". If the feature's manual acceptance check is not `passing`, it waits for "you have run <TST>".
- [ ] Any other state gives none.
- [ ] `/api/cockpit/state` serves it as `next_worker`, or null.
- [ ] Tests: the review case; the case waiting for the acceptance check; a feature with a verdict already gives none; a task in focus gives none; a missing focus gives none.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the next worker on `/api/cockpit/state`, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read how the focus item is resolved for the Now item (TASK-0691) and reuse it.

## Notes

- The words come from the sidecar, so the cockpit and any other reader (Deck) say the same thing.

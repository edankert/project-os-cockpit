---
type: "[[task]]"
id: TASK-0691
aliases: ["TASK-0691"]
title: "The sidecar names the item the main session works on now, with its phase and parent, and says when it is not the focus item"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
parent: "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
effort: "S"
due: ""
depends: ["[[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]]"]
blocks: ["[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]", "[[TASK-0694-The-Overview-Shows-The-Now-Phase-Then-The-Other-Phases-By-Status]]"]
related: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
tests: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
---

# The sidecar names the item the session works on now

`/api/cockpit/state` says which item the main session is working on now, as a trail of phase, feature and task (or phase and issue), with titles and statuses, and whether that item is the snapshot's focus item. The strip draws it (TASK-0692) and the overview uses its phase (TASK-0694). Needs no answer from Edwin.

## Definition of Done

- [x] The Now item is chosen by FEAT-0163 decision 2: the ticket the main session last wrote or created during its current prompt that is not at a terminal status; otherwise the ticket the main session last wrote or created; otherwise the snapshot's focus item (task, then issue, then feature, then phase, as `FOCUS_ORDER`). An agent's tickets and reads of any kind never choose it.
- [x] The answer carries the trail: the item, its parent (a task's feature or issue), and the phase (the item's `phase:`, else its parent's), each with ID, title, status and path. A missing link is left out, not invented.
- [x] The answer says whether the Now item is the focus item, and when it is not, names the focus item.
- [x] With no live session the Now item is the focus item.
- [x] For each agent, the answer names the phase and feature its tickets belong to when they differ from the trail's (FEAT-0163, criterion 10).
- [x] Tests: each of the three fallbacks; an agent's edit does not move the Now item; a done task is skipped; a task with no `phase:` takes its feature's; the focus flag; an agent in another phase.

## Steps

- [x] Read how the overview's focus block resolves slots against the index (TASK-0199) and reuse it for titles and statuses.
- [x] Use the main session's tickets from TASK-0690 and the prompt start stamp (`prompt_started`).
- [x] Add the field to `/api/cockpit/state`; add it to `/api/cockpit/sessions` only if Deck needs it, since it costs an index lookup per session.

## Notes

- "Terminal status" is the completed set the obligations code derives from `statuses` (`_statuses.COMPLETED_STATUSES`), not a hand list.
- When the main session wrote several tickets in one prompt, the most recent write wins. A planning prompt that writes a feature and then its tasks therefore lands on the last task; that is the reading the wording supports.

## Verification (2026-10-25)

- Built as `src/project_os_cockpit/now_trail.py`, served as `now` on `/api/cockpit/state`. A failure there is logged and leaves `now` null; the rest of the state still answers. Not added to `/api/cockpit/sessions`, since nothing that reads it needs it yet.
- `tests/test_now_trail.py`: 12 passed. It covers each of the three fallbacks; the newest write winning; a read never choosing; a finished ticket skipped; a task with no `phase:` taking its feature's; the focus flag and the focus item named when off focus; an agent in another phase named and one on the trail not; an agent's later write not choosing, both directly and through the tracker; a change note never choosing; and the state route serving all of it.
- Seven mutations, each caught after two tests were strengthened. The first run left two alive: an agent's write choosing survived because the test's two edits carried the same time, and a change note choosing survived because the test's note was already finished.
- The full Python suite: 2344 passed, 13 skipped.

**Two choices, open to dispute.** A change note is never the Now item: it records work done on another ticket, and the close-out that writes it would otherwise move the trail off the work at the last moment. A test note takes as its parent the first feature it covers, and a requirement takes the feature it implements. An issue has no parent, so it shows as phase ▸ issue when it has a phase, and as the issue alone when it has none.

**Shape served.** `now: {source: prompt|session|focus, item, parent, phase, is_focus, focus, agents}`, where `item`, `parent` and `phase` are `{id, title, status, type, rel}` or null; `focus` is the focus item when `is_focus` is false; `agents` maps an agent's id to the `phases` and `features` its tickets touch that are not on the trail.

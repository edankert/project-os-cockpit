---
type: "[[task]]"
id: TASK-0720
aliases: ["TASK-0720"]
title: "The sidecar stops reading Claude Code's to-do list: TASK-0704's reader, its tests and its fixture go, its register row is retired and RISK-0014 closes"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'We don't want the claude todo list but can we create a to-do list ourselves either inferring it from the tasks in the feature and features in the phase or create a separate one?'"
  - "Edwin 2026-10-27, choosing option A: 'yes, go ahead with A and the three steps'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]", "[[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input]]", "[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]"]
tests: []
---

# The sidecar stops reading Claude Code's to-do list

Edwin does not want the worker cards to show Claude Code's to-do list. In Claude Code 2.1.311 the to-do tools are off on current models, and turning them on costs context on every request and keeps a plan outside the record (FEAT-0167, open question 3). Line 3 of each card instead shows the tasks of the feature the worker is on, read from the notes (TASK-0705, as rewritten on 2026-10-27).

So the reader TASK-0704 built has no reader left. Nothing draws `todos` yet, so removing it changes nothing anyone sees.

## Definition of Done

- [x] `agent_hooks.py` no longer reads the to-do tools: the constants, `_unknown_todo_shape`, `_name_todo`, `_track_todos_locked`, `_todos_view`, the call in `ingest` and the clearing in `_track_work_locked` are gone. `/api/cockpit/state` and `/api/cockpit/sessions` no longer carry `todos`. *Evidence:* both files restored from `b7efc9a^`, the commit before TASK-0704; `grep -i todo` finds nothing in either.
- [x] `tests/test_worker_todos.py` and `tests/fixtures/claude_todo_tools_2.1.311.json` are removed. The rest of the suite passes unchanged. *Evidence:* pytest 2355 passed, 16 skipped, the count before TASK-0704.
- [x] The `server.py` docstring no longer mentions `todos`. *Evidence:* restored with `agent_hooks.py`.
- [x] The capability register's `api.read.worker-todos` row is marked retired, with a log line, in the same commit as this task's change note. Deck never adopted it. *Evidence:* the row and the 2026-10-27 log line; [[CHG-20261027-The-Sidecar-Stops-Reading-Claudes-To-Do-List]].
- [x] RISK-0014 is `closed`: the cockpit no longer depends on the to-do tools' input. *Evidence:* RISK-0014 `status: closed`, with the reason at the top of the note.
- [x] TASK-0704 keeps its record and says it was retired here. *Evidence:* TASK-0704's opening paragraph.

## Notes

- The capture facts TASK-0704 recorded (the tools are off by default, the two tool families, numbering in the response) stay in TASK-0704 and RISK-0014. They are the reason for this task, and the evidence if anyone proposes reading the list again.

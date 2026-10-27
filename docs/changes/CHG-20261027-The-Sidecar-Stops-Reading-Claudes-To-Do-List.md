---
type: "[[change]]"
id: CHG-20261027-The-Sidecar-Stops-Reading-Claudes-To-Do-List
title: "The sidecar stops reading Claude Code's to-do list, and /api/cockpit/state no longer carries todos"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0720-The-Sidecar-Stops-Reading-Claudes-To-Do-List]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
commit: "9bd6a6d"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py", "src/project_os_cockpit/server.py", "tests/test_worker_todos.py", "tests/fixtures/claude_todo_tools_2.1.311.json"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Sidecar-Keeps-Each-Workers-To-Do-List]]", "[[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input]]", "[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]"]
---

# The sidecar stops reading Claude Code's to-do list

## Summary

The sidecar no longer records the to-do list a Claude worker keeps with Claude Code's task tools, and `/api/cockpit/state` and `/api/cockpit/sessions` no longer carry `todos`. [[CHG-20261027-The-Sidecar-Keeps-Each-Workers-To-Do-List]] added it earlier the same day. Nothing drew it, so nothing anyone sees changes.

## Why

Edwin decided on 2026-10-27 that the worker cards do not show Claude Code's to-do list. In Claude Code 2.1.311 the to-do tools are off on current models unless `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` is set. Anthropic's documentation gives the reason: newer models track multi-step work without a written checklist, and the tools' definitions and reminders take up context. Turning them on would also keep a plan in `~/.claude/tasks/`, outside the notes.

Line 3 of each worker card will instead show the tasks of the feature the worker is on, read from the notes and drawn with the overview's squares ([[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares|TASK-0705]]).

## What went

- The to-do reader in `src/project_os_cockpit/agent_hooks.py`, and the `todos` sentence in `server.py`'s docstring for `/api/cockpit/state`. Both files are back to what they were before the reader.
- `tests/test_worker_todos.py`, 13 tests, and the captured payloads in `tests/fixtures/claude_todo_tools_2.1.311.json`. What the capture found stays in TASK-0704 and RISK-0014.
- The capability register's `api.read.worker-todos` row is retired. RISK-0014 is closed.

## Who notices

- **Nobody in the window.** Nothing drew `todos`.
- **Deck** had not adopted the row.

## Verification

- `grep -i todo` finds nothing in `agent_hooks.py` or `server.py`.
- The Python suite passes with the 13 tests removed.

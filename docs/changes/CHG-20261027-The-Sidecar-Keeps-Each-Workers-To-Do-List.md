---
type: "[[change]]"
id: CHG-20261027-The-Sidecar-Keeps-Each-Workers-To-Do-List
title: "The sidecar keeps each Claude worker's to-do list and serves it on /api/cockpit/state"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "b7efc9a"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py", "src/project_os_cockpit/server.py", "tests/fixtures/claude_todo_tools_2.1.311.json"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-Each-Worker-Has-A-Card-In-The-Right-Pane-And-The-Band-Above-The-Terminal-Is-Gone]]", "[[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input]]"]
---

# The sidecar keeps each Claude worker's to-do list

## Summary

The sidecar now records the to-do list each Claude worker keeps, and `/api/cockpit/state` serves it on that worker as `todos`. A worker is the main session or an agent it started. Nothing in the window draws the list yet; TASK-0705 draws it as squares on line 3 of each worker card. This is the third step of DES-0017's build.

Most sessions will have no list for now. In Claude Code 2.1.311, the version this was captured from, a session has no to-do tool unless `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` is set. FEAT-0167 open question 3 asks Edwin whether the cockpit's terminals should set it.

## What the sidecar records

- **Where it comes from.** Claude Code's to-do tools, as their calls pass through the hook posts the sidecar already receives. With the tools on, a session gets `TaskCreate`, which adds one entry, and `TaskUpdate`, which changes one. With `CLAUDE_CODE_ENABLE_TASKS=0` as well, it gets `TodoWrite`, which sends the whole list every time. Both are read.
- **When.** At PostToolUse, after the call has run. A new entry gets its number only in `TaskCreate`'s response, and every later `TaskUpdate` names the entry by that number.
- **Whose.** One session shares one list. An entry belongs to the worker whose call created it: the agent the call's `agent_id` names, or main. An update finds the entry wherever it is, so main can finish an agent's entry.
- **Each entry** has its `text`, its `state` (`done`, `doing` or `todo`, from Claude Code's `completed`, `in_progress` and `pending`), `note` when the text names a project-os ID such as `FEAT-0167`, and `active`, the words Claude Code shows while the entry is in progress ("Reading FEAT-0167").
- **No list is no key.** A worker with no list, or an emptied one, has no `todos`, so the card can fall back to the notes the worker touched.
- **How long.** A finished agent's list stays until the next prompt. Main's list stays until the session ends, including across the `SessionStart` Claude Code sends after a compaction.
- **A shape it cannot read** is ignored, and the sidecar logs one warning naming RISK-0014 for each kind of problem. The hook keeps working.

## Who notices

- **Edwin**, not yet. The list reaches the window with TASK-0705, and only for sessions with the to-do tools on.
- **Deck** tracks this through the capability register's new `api.read.worker-todos` row. `/api/cockpit/sessions` carries the same `todos`.

## Verification

- `tests/test_worker_todos.py`, 13 tests, replaying Claude Code's own payloads from `tests/fixtures/claude_todo_tools_2.1.311.json`. They cover a whole-list call; a create then two updates; an agent's list kept apart from main's, and main finishing an agent's entry; no `todos` for a worker with no list; a call posted twice; a deleted entry; a failed update; four unreadable shapes logging once each without breaking the hook; a finished agent's list kept until the next prompt; main's list across a compaction and gone at the session's end; and `/api/cockpit/state` serving it.
- Mutation check: twelve mutations each failed a test. They included dropping the state mapping in `TodoWrite` and in `TaskUpdate`, reading at PreToolUse, ignoring `agent_id`, updating only the caller's own list, serving an empty list, and logging on every call.
- The fixture was captured on 2026-10-27 from Claude Code 2.1.311 by a command hook in a scratch folder. It was not captured through the cockpit plugin, which forwards PostToolUse unchanged.

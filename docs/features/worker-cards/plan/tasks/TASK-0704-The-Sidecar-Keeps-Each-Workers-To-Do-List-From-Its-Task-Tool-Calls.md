---
type: "[[task]]"
id: TASK-0704
aliases: ["TASK-0704"]
title: "The sidecar keeps each Claude worker's to-do list, read from its task tool calls, and serves it per worker on /api/cockpit/state"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]"]
related: ["[[CHG-20261027-The-Sidecar-Keeps-Each-Workers-To-Do-List]]", "[[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input]]"]
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# The sidecar keeps each Claude worker's to-do list, read from its task tool calls, and serves it per worker on /api/cockpit/state

New data: the sidecar reads the to-do list a Claude worker keeps with its task tools, from the hook posts it already receives, and serves it per worker. Python only. **Retired the same day by [[TASK-0720-The-Sidecar-Stops-Reading-Claudes-To-Do-List|TASK-0720]] ([[CHG-20261027-The-Sidecar-Stops-Reading-Claudes-To-Do-List]]):** Edwin decided the cards do not show Claude Code's to-do list, so the reader, its tests and its fixture were removed. This note keeps what the capture found. Done 2026-10-27: [[CHG-20261027-The-Sidecar-Keeps-Each-Workers-To-Do-List]].

*(Title changed 2026-10-27. It said the list is read "at PreToolUse". It is read at PostToolUse, because a new entry gets its number only in the call's response; see Notes.)*

## Definition of Done

- [x] A real payload for each task tool the installed Claude Code sends (its name and input) is captured, stripped of anything private, and checked in as a test fixture. The change note names the Claude Code version. *Evidence:* `tests/fixtures/claude_todo_tools_2.1.311.json`, from Claude Code 2.1.311: `TaskCreate` and `TaskUpdate` from main and from a general-purpose agent, and `TodoWrite`, each at PreToolUse and PostToolUse. Captured from headless sessions in a scratch folder by a command hook that wrote its stdin to a file, the same stdin JSON the opt-in external hook posts and the cockpit plugin forwards for PostToolUse. Not captured through the plugin itself: the plugin rebuilds PreToolUse from `tool.call`, but this task reads PostToolUse, which the plugin forwards unchanged.
- [x] `agent_hooks.py` keeps, per worker (main or the agent its `agent_id` names), the latest to-do list: each entry's text and state, done, in progress or not started, in order. A whole-list call replaces the list; a per-entry create or update changes one entry. *Evidence:* `AgentSessionTracker._track_todos_locked`; states `done`, `doing`, `todo`; `test_a_whole_list_call_replaces_the_list`, `test_a_create_then_two_updates`, `test_an_agents_list_is_kept_apart_from_mains`.
- [x] An entry whose text names a project-os ID carries that ID, so a square can open the note. *Evidence:* `note` on the entry; `test_an_entry_carries_the_note_its_text_names`.
- [x] `/api/cockpit/state` serves the list on each worker as `todos`. A worker with no list has none, not an empty list, so the renderer can use the notes-touched fallback. *Evidence:* `test_the_state_route_serves_each_workers_list`, `test_a_worker_with_no_list_has_no_todos`.
- [x] A finished agent keeps its list until the next prompt, like its tickets. *Evidence:* `test_a_finished_agents_list_stays_until_the_next_prompt`. It is served on the agent in `agents_done`, which lists an agent for a minute after it stops; TASK-0707 changes that minute.
- [x] Input of an unknown shape is ignored with one log line and never breaks the hook (RISK-0014). *Evidence:* `test_an_unknown_shape_is_ignored_with_one_log_line`: four unreadable calls, four warnings naming RISK-0014, the hook still answers `busy`, and the same shape again logs nothing.
- [x] Tests: a whole-list call; a create then two updates; an agent's list kept apart from main's; an unknown tool shape ignored; a list kept after the agent stops and cleared at the next prompt. A mutation that drops the state mapping fails one. *Evidence:* `tests/test_worker_todos.py`, 13 tests. Twelve mutations each failed a test, among them dropping the state mapping in `TodoWrite` and in `TaskUpdate`.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the to-do list on `/api/cockpit/state`, in the same commit as this task's change note. *Evidence:* the `api.read.worker-todos` row and a log line.

## Steps

- [x] Read `AgentSessionTracker` and how TASK-0690 records tickets per worker at PreToolUse.
- [x] Capture the payloads before writing the parser; do not write it from memory of the tool's shape.
- [x] Add the list beside the tickets in the per-worker record.

## Notes

- Codex exposes no to-do list; its workers get none.
- The red "waiting on you" state is not a to-do state. It comes from a held permission prompt (FEAT-0167, decision 3).
- **What the capture showed** (2026-10-27, Claude Code 2.1.311):
  - **The tools are off by default.** A session has no to-do tool unless `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` is set. This session had none, and only 1 of 460 saved sessions in `~/.claude/projects` ever had them. So until something sets that variable, every card shows the notes-touched fallback. FEAT-0167 open question 3 asks Edwin whether the cockpit's terminals should set it.
  - **Two tool families.** With the variable set, a session gets `TaskCreate`, `TaskUpdate`, `TaskList` and `TaskGet`. With `CLAUDE_CODE_ENABLE_TASKS=0` as well, it gets `TodoWrite`, which sends the whole list every time. Both are read.
  - **A new entry is numbered in the response.** `TaskCreate`'s input carries only `subject`, `description` and sometimes `activeForm`. Claude Code returns the number (`{"task": {"id": "1"}}`), and every `TaskUpdate` names the entry by it. So the list is read at PostToolUse. That is also where the call is known to have run.
  - **One session shares one list.** An agent's entries are numbered after main's (main 1 and 2, the agent 3 and 4), and its calls carry `agent_id`. An entry belongs to the worker that created it, and an update finds the entry wherever it is.
- **Decided while building:**
  - A `TaskUpdate` to an entry the sidecar never saw created changes nothing, because its text is unknown. This happens when the sidecar starts in the middle of a session. The card then shows fewer squares, not wrong ones.
  - Main's list outlives a `SessionStart`, because Claude Code sends one after a compaction and the list survives that. It goes at `SessionEnd`. Agents' lists go at both, as their tickets do.
  - `TaskList` and `TaskGet` change nothing. Their responses could repair a list, but no fixture has a `TaskList` response yet.
  - An unreadable shape logs once per kind per sidecar process, not once per call, so a Claude Code update that changes the shape does not fill the log.

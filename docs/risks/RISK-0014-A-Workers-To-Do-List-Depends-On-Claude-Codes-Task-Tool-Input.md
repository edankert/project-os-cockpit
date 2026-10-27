---
type: "[[risk]]"
id: RISK-0014
aliases: ["RISK-0014"]
title: "A worker's to-do list is read from the input of Claude Code's task tools, which Claude Code can rename or reshape in any release"
status: closed
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]"]
likelihood: medium
impact: low
mitigation:
  - "TASK-0704 parses the task tools' input from a captured fixture, ignores any shape it does not know with one log line, and never lets it break the hook"
  - "A worker with no list falls back to the notes it touched, so a changed shape shows fewer squares rather than wrong ones"
related: ["[[RISK-0004-Hook-Injection-Surface]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
---

# A worker's to-do list depends on Claude Code's task tool input

**Closed 2026-10-27 ([[TASK-0720-The-Sidecar-Stops-Reading-Claudes-To-Do-List|TASK-0720]], [[CHG-20261027-The-Sidecar-Stops-Reading-Claudes-To-Do-List]]).** Edwin decided the worker cards do not show Claude Code's to-do list. Line 3 shows the tasks of the feature the worker is on, read from the notes, and the sidecar no longer reads the to-do tools. Nothing in the cockpit depends on their input any more. The findings below stay as the reason, and as the evidence if anyone proposes reading the list again.

## Description

The worker cards draw each Claude worker's to-do list as squares ([[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane|FEAT-0167]]). The sidecar reads the list from the input of Claude Code's task tools as they pass through the PreToolUse hook ([[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls|TASK-0704]]). Those tool names and their input are Claude Code's, not a published contract. A Claude Code release can rename the tools, split one into several, or change the fields, and the cards would then show no list or a stale one.

## Mitigation

- Parse from a payload captured from a real session, kept as a test fixture, never from memory of the shape.
- Ignore an unknown shape with one log line; the hook keeps working.
- Fall back to the notes the worker touched, all green, so the card still says something true.

## What TASK-0704 found (2026-10-27)

The shape was captured from Claude Code 2.1.311 into `tests/fixtures/claude_todo_tools_2.1.311.json` ([[CHG-20261027-The-Sidecar-Keeps-Each-Workers-To-Do-List]]). Three facts widen this risk:

- **The tools are off by default.** A session has none unless `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` is set. Claude Code can change that default as well as the shape. FEAT-0167 open question 3 asks whether the cockpit sets it.
- **There are two families.** `TaskCreate` and `TaskUpdate` by default, `TodoWrite` with `CLAUDE_CODE_ENABLE_TASKS=0`. A release can retire either.
- **The list depends on the response, not only the input.** A new entry's number arrives only in `TaskCreate`'s response, so a change to the response shape loses new entries. That case is logged like an unknown input.

## Triggers

- A worker's terminal shows a to-do list and its card shows none.
- The sidecar's log names an unknown task tool shape after a Claude Code update.

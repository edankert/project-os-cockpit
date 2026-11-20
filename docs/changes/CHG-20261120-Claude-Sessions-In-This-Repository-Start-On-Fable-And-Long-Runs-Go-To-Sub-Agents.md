---
type: "[[change]]"
id: CHG-20261120-Claude-Sessions-In-This-Repository-Start-On-Fable-And-Long-Runs-Go-To-Sub-Agents
title: "A Claude session started in this repository runs Fable, and hands long runs to sub-agents on Opus and Sonnet"
status: merged
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
commit: ""
pr: ""
impacts: [".claude/settings.json", ".claude/agents/implementer.md", ".claude/agents/closer.md", ".claude/agents/scout.md", "CLAUDE.md", "src/project_os_cockpit/project_row.py", "tools/adapters/claude-code/hooks/handover-reminder.sh", "tools/adapters/claude-code/hooks/agent-model-pin.sh", "tools/adapters/claude-code/hooks/model-routing-hint.sh", "tools/scripts/generate-adapters.py"]
platforms: []
issues: []
features: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]", "[[RISK-0018-A-Fable-Session-That-Keeps-The-Work-Costs-About-Twice-Opus-Alone]]", "[[TASK-0828-Project-Os-Generates-The-Implementer-Closer-And-Scout-Sub-Agents]]", "[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]", "[[TASK-0830-This-Repository-Runs-Fable-In-Front]]", "[[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States]]"]
---

# Claude sessions in this repository start on Fable, and long runs go to sub-agents

## Summary

A Claude session you start in this repository now runs Fable 5.2. It is told to hand any run of more than about ten tool calls to a sub-agent: programming to `implementer` on Opus 5.5, close-out to `closer` and bulk reading to `scout`, both on Sonnet 5.5. You chose this on 2026-11-20, after a benchmark measured it at 1.34 times the cost of Opus alone, against 2.19 for Fable doing everything ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]).

## What changed

- **The model.** `.claude/settings.json` pins `"model": "fable"` where it pinned `"opus"`. A Fable session here no longer shows the wrong-model warning; a session on Opus now does.
- **Three new sub-agents.** `.claude/agents/` holds `implementer`, `closer` and `scout` beside `planner` and `independent-reviewer`. Each file pins its model. project-os generates them (`tools/scripts/generate-adapters.py`), so they are edited there.
- **The per-prompt line.** For a task in progress it now names the three agents, where it said to implement in the session. In the project line above the Claude prompt the route reads `hand over long runs`, and the sidecar's project-row answer carries the same words.
- **A reminder.** After 15 tool calls in one turn of the main session, one line is added to the session's context saying to hand the rest over. It comes again at 45, 75 and every further 30. A sub-agent's calls are not counted. *Corrected the same day (TASK-0834):* in Code Mode a script counts as one call. The first version counted every call a script made, and in a test session the reminder then came 14 times in 90 seconds. `PROJECT_OS_HANDOVER_AFTER` in the settings `env` changes the number, and `0` switches it off.
- **A refusal.** A hand-over that passes its own `model` for one of the five agents is refused, with a message naming the agent's pin. Without this a Fable session could run the implementer on Fable, and nobody would see the saving go.
- **`CLAUDE.md`.** The "Model routing" section is rewritten for all of this. It no longer says the planner is pinned to `claude-fable-5`.

All of it except the pin and `CLAUDE.md` comes from the project-os template (commits `0c9f822` and `444acf0` there, local).

## What you may notice

- A session that was open before this change keeps its model. It also cannot start `implementer`, `closer` or `scout` until it is started again, because Claude Code reads the agent files when a session starts.
- A resumed session keeps the model it was saved with, whatever the pin says.
- No hook can make a session hand work over. The reminder is a line of text; [[RISK-0018-A-Fable-Session-That-Keeps-The-Work-Costs-About-Twice-Opus-Alone|RISK-0018]] is the cost if a session ignores it.
- A sub-agent that runs in the background cannot answer a permission prompt. On 2026-11-20 a close-out agent waited eleven minutes on one: it set a task to `done` that linked no test, and the verification gate asks a person about that. Link the test before handing over a close-out.

## Impact

- **Sidecar**: the route label in `project_row.py`, served in the project-row answer for a task in progress.
- **Capability register**: `api.read.project-row` gains a dated line.
- **Template files**: synced from project-os `444acf0`; this repository's `tools/adapters/codex/ADAPTER.md` was merged by hand and keeps its cockpit section.

## Verification

- [[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States|TST-0118]], `bash tools/scripts/test-handover.sh`: 50 assertions, 0 failures. It covers the reminder at 15 and 45, none below 15 or between, `0` switching it off, a sub-agent's calls not counted, the refusal and the calls that pass.
- `.venv/bin/pytest tests/test_project_row.py -q`: 22 passed.
- `claude -p` started in this folder with no `--model`, 2026-11-20: the reply came from `claude-fable-5-2`.
- In the session that built this, the reminder appeared after the 15th, 45th, 75th, 105th, 135th and 165th tool call of one turn.
- [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]] is the check for you to walk in a cockpit terminal.

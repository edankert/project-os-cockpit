---
type: "[[task]]"
id: TASK-0829
aliases: ["TASK-0829"]
title: "A main session that runs long is reminded to hand over, and a hand-over that sets its own model is refused"
status: backlog
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
parent: "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
effort: ""
due: ""
depends: []
blocks: ["[[TASK-0830-This-Repository-Runs-Fable-In-Front]]", "[[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin]]"]
related: []
tests: []
---

# A main session that runs long is reminded to hand over, and a hand-over that sets its own model is refused

## Definition of Done
- [ ] HOOKS.md in project-os has two new hook contracts, each with a number, an event, what it reads, what it writes and its exit codes.
- [ ] A PostToolUse hook counts the main session's tool calls in the current turn. At 15 calls it adds one reminder to the context to hand the rest to a sub-agent, and again at every further 30 (45, 75). The count belongs to the turn: a new prompt starts it again. A hand-over itself is not counted.
- [ ] The threshold is read from an environment variable (`PROJECT_OS_HANDOVER_AFTER`, default 15); `0` turns the reminder off.
- [ ] Calls made by a sub-agent are not counted toward the main session's total.
- [ ] A PreToolUse hook on the Agent tool refuses a call that passes `model` for an agent type whose file under `.claude/agents/` pins a model, with a message naming the agent and its pin. A call without `model`, or for an agent type with no pinned file, passes.
- [ ] Both hooks are registered in `tools/adapters/claude-code/hooks.json`, and a new harness, `bash tools/scripts/test-handover.sh` in project-os, covers: the reminder at the threshold, none below it, none between 16 and 44, `0` turning it off, a sub-agent's calls not counted, the refusal, and the passing cases. The new assertions are not added to `test-hooks.sh`, because project-os-dev's TST-0007 cites that file's assertions by position.

## Steps
- [ ] Find how a PostToolUse hook tells a sub-agent's call from the main session's in Claude Code's hook input (an agent id, a transcript path, or a field the event carries). Record what was found in HOOKS.md.
- [ ] Choose where the per-turn count lives (a small file keyed by session id under the project's runtime folder is the obvious choice) and reset it on UserPromptSubmit.
- [ ] Write both hooks as shell scripts under `tools/adapters/claude-code/hooks/`, the contracts in HOOKS.md, and the registration in `generate-adapters.py`.
- [ ] Add the test cases; run `test-hooks.sh`; commit in project-os, local only.

## Notes
Measured 2026-11-20 in Claude Code 2.1.329, with a hook that logged its input in a scratch folder, Code Mode on and off: a hook sees every tool call, including the ones a Code Mode script makes. A sub-agent's call carries `agent_id` and `agent_type`; a main-session call carries neither. Every call carries `prompt_id`, one value per user turn, so the count needs no reset hook. A hand-over is `tool_name: Agent` with `tool_input.subagent_type` and, when set, `tool_input.model`.

Why the reminder: in the benchmark, Fable handed only the close-out to a sub-agent and kept the programming ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]], "How the sub-agents and the advisor were used"). No hook can make a session delegate; adding a line to its context is the only lever.

Why the refusal: a `model` passed on the Agent call overrides the pin in the agent file, so a Fable session could run the implementer on Fable and lose the saving without anyone seeing it.

The new environment variable is a configuration surface; it is listed in the feature's risk scan.

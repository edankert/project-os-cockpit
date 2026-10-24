---
type: "[[task]]"
id: TASK-0689
aliases: ["TASK-0689"]
title: "A session says which agents it has running and what each is running now, in the session list and in the strip above the terminal"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[ISS-0327-The-Session-List-Does-Not-Say-Which-Agents-A-Session-Has-Running-Or-What-Command-It-Is-Running]]", "Edwin 2026-10-24: 'go with your suggestions and build I would say we just build it in the cockpit.'"]
parent: "[[ISS-0327-The-Session-List-Does-Not-Say-Which-Agents-A-Session-Has-Running-Or-What-Command-It-Is-Running]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]", "[[FEAT-0019-Agent-Hook-Ingestion]]", "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
tests: []
---

# A session says which agents it has running and what it is running

ISS-0327: the cockpit receives which agents a Claude session starts and which tools it runs, and drops both. This task keeps them on the session and shows them in the strip above the terminal. Edwin chose to build it in the cockpit; Deck can adopt it later from the capability register.

## Definition of Done

- [x] **The plugin sends whose tool call it is.** `preToolUsePayload` sends the call's `agentId` as `agent_id`, not inside `tool_input`. The plugin forwards `PostToolUseFailure`.
- [x] **`agents`** on a live session: one entry per running agent, `{id, type, description, started, running}`. `SubagentStart` adds it; `SubagentStop` and `SessionEnd` remove it. A turn ending does not, because an agent started in the background outlives it. `description` comes from the parent's `Agent`/`Task` call with the same `subagent_type`, oldest first; it is empty when there is none.
- [x] **`running`**: the main loop's oldest open tool call, `{tool, words, started}`, or null. `words` is the start of a `Bash` command, or of an `Agent` call's description, clipped as prompts are. An agent's own calls show on its entry, not the session's. A call closes at its `PostToolUse` or `PostToolUseFailure` by `tool_use_id`; every open call closes at `Stop`, `Interrupt`, the next prompt and `SessionEnd`, which catches a call refused at the permission prompt.
- [x] Both are served by `_slim`, so `/api/cockpit/sessions` and `/api/cockpit/state` carry them; empty and null when the session is not live.
- [x] **The strip's session row** shows them while the session is live, for example `▶ Bash: pytest -q · 2 independent-reviewer`, with each agent's description and current tool in the tooltip.
- [x] Tests: the plugin sends `agent_id` and forwards the failure; the sidecar adds and removes agents, matches descriptions, keeps an agent's call off the session, closes calls on each path above, and serves nothing for an ended session; the renderer draws and clears the row. Each guard undone once fails a test.
- [x] The capability register gains dated lines; ISS-0327 is `fixed`.

## Notes

- **PreToolUse moved to `tool.call`.** The plan was to read `agentId` in the `classic.PreToolUse` hook. That hook's input never carries it; only `tool.call`'s does (the engine's `ToolCallInput`). Posting from `tool.call` also means a refused call never opens.

- **A test run is not tracked here.** A `Bash` call started in the background gets its `PostToolUse` at once, and a pre-push run happens inside `git push`. The test-run file covers both, and runs from another terminal; the strip's project row already shows it (FEAT-0162).
- **Why the parent is the issue, not FEAT-0156.** FEAT-0156 is done and approved; reopening it would void its review for a change that adds to what the plugin reports without changing what it already does.

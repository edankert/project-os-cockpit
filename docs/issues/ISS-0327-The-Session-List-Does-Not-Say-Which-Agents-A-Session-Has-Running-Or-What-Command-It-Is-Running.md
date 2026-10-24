---
type: "[[issue]]"
id: ISS-0327
aliases: ["ISS-0327"]
title: "The cockpit's session list does not say which agents a session has running, such as a review agent, or which command it is running now, so Deck cannot show them"
status: fixed
phase: ""
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["Edwin 2026-10-24, in project-os-deck: 'I think we should not just show the sessions we should also show the agents involved (or maybe just show the agents) .. for instance we need to show when a review agent is running or if we are waiting for a test or tests to be completed ...'", "Edwin 2026-10-24, in project-os-deck: 'go with your recommendations, file the cockpit issue'", "[[project-os-deck#DES-0007]], question 6"]
reported_by: agent
question: ""
severity: medium
component: "cockpit-server"
parent: ""
related: ["[[CHG-20261024-A-Session-Says-Which-Agents-It-Runs-And-What-It-Is-Running]]", "[[FEAT-0019-Agent-Hook-Ingestion]]", "[[project-os-deck#DES-0007]]", "[[project-os-deck#FEAT-0038]]"]
tests: []
tasks: ["[[TASK-0689]]"]
---

# The session list does not say which agents a session has running, or what command it is running

## Problem

**Deck cannot show that a cockpit session has a review agent running, or that it is waiting on a long command such as a test suite, because the cockpit does not keep either.** Deck's overview is to show each running session with the agents it has started and what it waits on ([[project-os-deck#DES-0007]], accepted by Edwin on 2026-10-24). Deck's own sessions record both. The cockpit's sessions, which run most of the work, do not.

The cockpit already receives what it needs, from Claude Code's hooks, and drops it:

- `SubagentStart` and `SubagentStop` arrive with the agent's kind (`agent_type`) and its id (`agent_id`). `AgentHookIngest` puts the latest one on the passing `activity` event only (`agent_hooks.py`, around line 601). It keeps no list on the session.
- `PreToolUse` and `PostToolUse` arrive with the tool's name and input. Only the tool's name goes on the passing event, and only edits are recorded on the session (around line 483).

So `GET /api/cockpit/sessions` cannot say which agents a session has running, or what it is running now.

> [!quote] As reported — 2026-10-24 (user:edwin, in project-os-deck)
> I think we should not just show the sessions we should also show the agents involved (or maybe just show the agents) .. for instance we need to show when a review agent is running or if we are waiting for a test or tests to be completed ...

## Repro

1. In a cockpit terminal, ask Claude to start two `independent-reviewer` agents, then to run a test suite that takes a minute.
2. While they run, read `GET /api/cockpit/sessions` for that workspace.

## Expected

The session's entry lists:

- **`agents`**: the agents it has running. Each has its id, its kind (`agent_type`, such as `independent-reviewer`), the words the session gave it when that is available (the `Agent`/`Task` tool's `description`), and when it started. An agent leaves the list at its `SubagentStop`.
- **`running`**: the tool it is running now, or null. That is its name, its first words (for `Bash`, the start of its `command`, clipped, as prompts are), and when it started. It clears at the matching `PostToolUse`.

Both are empty or null for a session that has ended, or is no longer live.

## Actual

Neither is kept. The entry's `state` says `busy`, and nothing says why.

## Evidence

- `src/project_os_cockpit/agent_hooks.py`: the `SubagentStart`/`SubagentStop` branch writes `activity["subagent"]` and `activity["subagent_id"]` only; the `PreToolUse`/`PostToolUse` branch writes `activity["tool"]` and records edited files; `_slim` (the session list's shape) has neither.
- On 2026-10-24 Deck's design work ran two review agents from a cockpit-recorded session; its entry in `.cockpit/sessions.json` showed `state: busy` and no sign of them.

## Next Actions

- [x] Triage: fixed under [[TASK-0689-A-Session-Says-Which-Agents-It-Has-Running-And-What-It-Is-Running|TASK-0689]] in PHASE-046, built in the cockpit (Edwin, 2026-10-24).
- [x] Record `agents` and `running` on the session, and serve them in `/api/cockpit/sessions`; add them to the capability register so Deck can adopt them (`docs/reference/cockpit-capability-register.md`).
- [x] Check two edge cases while building: a tool call made inside an agent arrives under the parent session, so `running` should say whose it is or keep the parent's own; a `Bash` call started in the background gets its `PostToolUse` at once, so it is never "running" here, and a long background run needs another sign.

## Notes

- Filed from project-os-deck on 2026-10-24, from a separate worktree of this repository on the branch `deck-iss-session-agents`, because another session had uncommitted work in the main checkout. Merged into `main` as `d31a170`.

## Review (2026-10-24)

The problem is as described: `agent_hooks.py` writes subagent and tool facts onto the passing activity event only, and `_slim`, which feeds both `/api/cockpit/sessions` and `/api/cockpit/state`, has neither. Three gaps the fix must handle:

1. **The cockpit plugin buries the agent id.** For a call inside an agent, Claude Code hands the plugin `agentId`; `preToolUsePayload` spreads it into `tool_input`. The `PostToolUse` post keeps `agent_id`, because it is forwarded as Claude Code's own JSON.
2. **A tool call does not always end with a `PostToolUse`.** A failed call sends `PostToolUseFailure`, which nothing handles; a call refused at the permission prompt sends nothing.
3. **An agent can outlive the turn that started it**, when started in the background, so a turn ending must not clear `agents`.

Waiting on tests is better read from the test-run file than from `running`, which never sees a background run or a pre-push run; the strip's project row already shows it.


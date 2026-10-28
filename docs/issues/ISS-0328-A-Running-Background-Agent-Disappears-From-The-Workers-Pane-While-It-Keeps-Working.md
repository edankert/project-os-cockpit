---
type: "[[issue]]"
id: ISS-0328
aliases: ["ISS-0328"]
title: "A background agent that is still working disappears from the workers pane, because the sidecar drops it and nothing brings it back"
status: triage
phase: ""
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["Edwin 2026-10-28, in your-sudoku: 'why is the general purpose agent not shown as a worker in the workers section?'", "Edwin 2026-10-28, in your-sudoku: 'create the cockpit bug'"]
reported_by: agent
question: ""
severity: medium
component: "cockpit-server"
parent: ""
related: ["[[ISS-0327]]", "[[FEAT-0167]]", "[[FEAT-0019-Agent-Hook-Ingestion]]"]
tests: []
---

# A background agent that is still working disappears from the workers pane

## Problem

**A general-purpose agent that the your-sudoku session started in the background is missing from the workers pane, although it is still working and committing.** Edwin noticed it on 2026-10-28. The sidecar's `/api/cockpit/state` lists the session as live, with an empty `agents` list and an empty `agents_done` list.

Once the sidecar has dropped an agent, nothing brings it back. `PreToolUse` and `PostToolUse` events that carry the agent's `agent_id` open and close calls, but they never add the agent to `agents` (`AgentSessionTracker._track_work_locked`, `agent_hooks.py` around line 1050). So an agent missing from `agents` stays missing until it stops, and then its `SubagentStop` finds nothing to move to `agents_done` (`agents.pop(agent_id, None)` returns None). The worker never shows, not even as finished.

How the agent was dropped in this case is not known. There are two ways, and the sidecar keeps no event log that tells them apart:

1. **Its `SubagentStart` never reached the sidecar.**
2. **A `SessionStart` or `SessionEnd` for the same session id arrived while it ran.** That branch clears `agents`, `agent_requests`, `agents_done` and the tickets (`agent_hooks.py` lines 1030 to 1037). The comment there assumes a resumed session's earlier agents are over. A background agent outlives a compaction, a resume or a clear, so it is not over. The reproduction below shows this path drops a running agent.

> [!quote] As reported — 2026-10-28 (user:edwin)
> why is the general purpose agent not shown as a worker in the workers section?

## Repro

Path 2, with the sidecar's own tracker (run with the bundled runtime, `desktop/python-runtime/darwin-arm64/python/bin/python3`):

```python
import sys, tempfile
from pathlib import Path
sys.path.insert(0, "src")
from project_os_cockpit.agent_hooks import AgentSessionTracker

ws = Path(tempfile.mkdtemp()); (ws / "docs").mkdir()
t = AgentSessionTracker(docs_root=ws / "docs")
S = "sess-1"
def ev(name, **kw): t.ingest({"hook_event_name": name, "session_id": S, "agent": "claude", **kw})
def agents():
    s = next(x for x in t.sessions_payload() if x.get("session_id") == S)
    return [a.get("type") for a in s.get("agents") or []], [a.get("type") for a in s.get("agents_done") or []]

ev("UserPromptSubmit", prompt="build it")
ev("PreToolUse", tool_name="Agent", tool_use_id="tu1", tool_input={"subagent_type": "general-purpose", "description": "Build"})
ev("SubagentStart", agent_id="ag1", agent_type="general-purpose")
ev("PostToolUse", tool_name="Agent", tool_use_id="tu1")
ev("Stop"); ev("UserPromptSubmit", prompt="next question")
print(agents())   # (['general-purpose'], [])
ev("SessionStart", source="compact")
print(agents())   # ([], [])
ev("PreToolUse", tool_name="Bash", tool_use_id="tu2", tool_input={"command": "ls"}, agent_id="ag1")
print(agents())   # ([], [])  the agent is working and still not listed
```

Output on `b5d95b8`, 2026-10-28:

```
(['general-purpose'], [])
([], [])
([], [])
```

## Expected

- A running agent stays in `agents` until its own `SubagentStop`, whatever session events arrive meanwhile. `SessionStart` with `source: compact` keeps it. Only `SessionEnd`, or the Claude process for that session exiting, ends it.
- An event that carries an `agent_id` the sidecar does not know adds that agent to `agents`. Its kind is unknown until a `SubagentStop` or the transcript says so, so it shows as "agent". A lost `SubagentStart` then costs the description, not the whole card.

## Actual

The agent is not in `agents` while it works. Its stop leaves no trace in `agents_done`.

## Evidence

- `/api/cockpit/state` on port 8765, 2026-10-28 14:00 GMT: session `c92f45e5-…` live, `agents: []`, `agents_done: []`. The general-purpose agent started at 12:44 GMT and was committing to your-sudoku at the time (`bd9930b`, `1cd8c1f`, then TASK-0262's work).
- The sidecar process (pid 39906) started at 12:02 GMT, before the agent, so a sidecar restart did not lose it.
- A probe agent (Explore) started at 14:03 GMT showed up correctly: listed while it ran, then in `agents_done`. So `SubagentStart` and `SubagentStop` do arrive for a new agent.
- The your-sudoku session had no compaction after 12:44: its transcript's last `compact_boundary` is 2026-10-26 19:39 UTC. So if path 2 dropped the agent, the `SessionStart` or `SessionEnd` came from something else.

## Next Actions

- [ ] Log each hook event's name, `session_id`, `agent_id` and `source` in a small ring buffer served by the sidecar. Then the next missing agent shows which path dropped it.
- [ ] Keep running agents across `SessionStart` (at least `source: compact` and `resume`). Clear them on `SessionEnd`, or when the session's Claude process is gone (TASK-0732's running-process read).
- [ ] Add an agent the sidecar does not know when an event names its `agent_id`.
- [ ] Turn the reproduction above into a test in `tests/test_agent_hooks.py` that fails today.

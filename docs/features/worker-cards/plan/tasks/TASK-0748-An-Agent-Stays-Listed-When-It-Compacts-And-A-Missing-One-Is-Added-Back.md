---
type: "[[task]]"
id: TASK-0748
aliases: ["TASK-0748"]
title: "An agent stays listed when it compacts, and one the sidecar is missing is added back when it next works"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin 2026-10-28, in your-sudoku: 'why is the general purpose agent not shown as a worker in the workers section?'"
  - "Edwin 2026-10-28: 'review and fix ISS-0328'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[ISS-0328]]", "[[TASK-0689]]", "[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]"]
tests: []
---

# An agent stays listed when it compacts, and one the sidecar is missing is added back

This fixes [[ISS-0328]]: a general-purpose agent in your-sudoku vanished from the workers pane while it went on working and committing.

## The cause

The agent's own conversation was compacted at 13:34 GMT on 2026-10-28, 50 minutes after it started. Its transcript (`subagents/agent-a944d7a951eae1ab3.jsonl`) records a `compact_boundary` and then a `SessionStart:compact` hook. A compacting agent fires `SessionStart` with its parent's session id. The sidecar read every `SessionStart` as the session starting again and cleared the session's agents, the agent that had compacted among them. Nothing added it back: its later tool calls named it by `agent_id`, but only a `SubagentStart` adds an agent.

The issue's two guesses were close. It was path 2, a `SessionStart` for the same session id, but from the agent, not from the main session, which had not compacted since 2026-10-26.

## The change

- A `SessionStart` whose `source` is `compact`, or that carries an `agent_id`, keeps the session's agents, open calls, finished agents and tickets. Compaction does not stop anything. A resume, a clear or a start still empties the session, as before.
- A `SessionEnd` that carries an `agent_id` is the agent's, not the session's: it does not end the session.
- A tool call or a `SessionStart` that names an agent the sidecar does not list adds that agent. Its kind comes from the event's `agent_type`, or else from the agent's own `.meta.json` beside the session transcript, which Claude Code writes with the kind and the description. Without either it shows as a plain agent. A pending `Agent` call of that kind gives its description, as `SubagentStart` does. An agent already in the finished list is not added back, because a late tool event can arrive after its stop.
- A `SubagentStop` for an agent the sidecar does not list still puts it in the finished list.
- The sidecar keeps the last 200 hook events (time, event, session, agent, source) and serves them at `GET /api/cockpit/hook-log`, so the next missing worker shows which event dropped it.

## Definition of Done

- [x] The issue's reproduction, and an agent's own compaction, keep the agent listed; a resume still empties the session. *Evidence:* `_track_work_locked` returns before clearing for a `SessionStart` with `source: compact` or an `agent_id`; tests "the issue's reproduction keeps the agent", "an agent's own compaction keeps it and its neighbours" and "a resume or a clear still empties the session".
- [x] An unknown agent's tool call adds it, with its kind and description when the event or the meta file has them; a stopped agent is not added back; an unknown agent's stop is recorded. *Evidence:* `_adopt_agent_locked` from `PreToolUse` and from an agent's `SessionStart`; `_agent_identity` takes the kind from `agent_type` or `_agent_meta`, the description from `_take_request` or the meta file; `_done_ids` keeps a stopped agent out; `SubagentStop` records an unlisted agent once. Tests "an unlisted agent at work is listed again", "a late SubagentStart fills in…", "the meta file names an agent…", "a stopped agent is not listed again…".
- [x] An agent's `SessionEnd` does not end the session. *Evidence:* the `SessionEnd` branch of `ingest` ends the session only when the event names no agent; test "an agent's own session end does not end the session".
- [x] `/api/cockpit/hook-log` serves the last 200 events. *Evidence:* `hook_log()` over a 200-entry deque filled at the top of `ingest`; the route in `server.py`; test "the hook log serves the last events" through a live server.
- [x] Tests cover each; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `tests/test_agent_survives_compaction.py`, 9 tests; 17 mutations each fail a test. Python 2425 passed plus the re-anchored TASK-0744 guard. Register: dated line on `api.read.agents` and the endpoint in its column; [[CHG-20261028-An-Agent-Stays-Listed-When-It-Compacts]].

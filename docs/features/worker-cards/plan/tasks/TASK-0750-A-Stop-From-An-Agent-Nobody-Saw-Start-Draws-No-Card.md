---
type: "[[task]]"
id: TASK-0750
aliases: ["TASK-0750"]
title: "A stop from an agent the sidecar knows nothing about draws no finished card"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin 2026-10-28: \"Can you also review what is happening to the agents in the your-sudoku project, they seem to show agents without any extra information, so not really useful ... are they actual agents, is there not more info about what they were created for?\""
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0748-An-Agent-Stays-Listed-When-It-Compacts-And-A-Missing-One-Is-Added-Back]]", "[[ISS-0328]]"]
tests: []
---

# A stop from an agent the sidecar knows nothing about draws no finished card

TASK-0748 made a `SubagentStop` for an agent the sidecar had not listed put that agent in the finished list, so that an agent whose start was lost still shows as finished. Within ten minutes of the restart, your-sudoku's card listed 13 finished agents with no kind and no description.

They are not agents anyone started. The sidecar's hook log shows a `SubagentStop` about every 32 seconds from 14:34, when the session's general-purpose agent resumed work. None has a `SubagentStart`, a tool call, an `agent_type`, a transcript or a `.meta.json` file. The pattern fits the short model call Claude Code makes now and then to summarise a background agent's progress, but the hook log kept too little to confirm it.

Now:

- an unlisted agent's `SubagentStop` is recorded only when something says what the agent was: an `agent_type` on the event, or its `.meta.json` file. Otherwise it is dropped, as it was before TASK-0748;
- the hook log also keeps each event's `agent_type` and whether it named an agent transcript that exists, so the next unknown agent can be told apart without guessing.

An agent the sidecar listed from its tool calls (TASK-0748) still moves to the finished list when it stops, whatever is known about it. The 13 blank entries already on your-sudoku's card go at the session's next prompt, as every finished agent does.

## Definition of Done

- [x] An unlisted stop with no kind and no meta file draws nothing; one with either is recorded as before; a listed agent's stop is unchanged. *Evidence:* the `SubagentStop` branch of `_track_work_locked` records an unlisted agent only `if kind or description`, both from `_agent_identity` (the event's `agent_type`, or the meta file); a listed agent's stop is unchanged.
- [x] The hook log keeps `agent_type` and `has_transcript`. *Evidence:* each `_hook_log` entry carries `agent_type` and `has_transcript` (`agent_transcript_path` names a file).
- [x] Tests cover each; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `tests/test_agent_survives_compaction.py`, extended in three tests; 6 mutations each fail a test. Python 2426 passed. Register: dated line on `api.read.agents`; [[CHG-20261028-A-Stop-From-An-Unknown-Agent-Draws-No-Card]].

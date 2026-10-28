---
type: "[[change]]"
id: CHG-20261028-A-Stop-From-An-Unknown-Agent-Draws-No-Card
title: "A stop from an agent the sidecar knows nothing about draws no finished card"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0750-A-Stop-From-An-Agent-Nobody-Saw-Start-Draws-No-Card]]"]
commit: "ed6180e"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-An-Agent-Stays-Listed-When-It-Compacts]]"]
---

# A stop from an agent the sidecar knows nothing about draws no finished card

## Summary

Blank finished agents no longer pile up on a project card. After [[CHG-20261028-An-Agent-Stays-Listed-When-It-Compacts]], your-sudoku's card listed 13 finished agents with no kind and no description within ten minutes.

They were `SubagentStop` events about every 32 seconds, from agents with no start, no tool calls, no kind, no transcript and no metadata file. They began when the session's background agent resumed work, which fits Claude Code's own periodic progress summaries of a background agent. The previous change recorded every unlisted stop as a finished agent.

Now an unlisted agent's stop is recorded only when the event's `agent_type` or the agent's `.meta.json` says what it was. Otherwise it is dropped, as before that change. An agent listed from its tool calls still finishes normally. The hook log at `/api/cockpit/hook-log` also keeps `agent_type` and `has_transcript`, so the next unknown agent can be identified rather than guessed at.

## Risk scan

None new. `has_transcript` checks whether the path the event names is a file; nothing is read from it.

## Verification

- `tests/test_agent_survives_compaction.py`: unnamed stops draw nothing; a stop named by `agent_type` or a meta file is recorded; an agent listed from its calls still finishes; the log's two new fields.
- 6 mutations each fail a test.
- Python 2426 passed.

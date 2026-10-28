---
type: "[[change]]"
id: CHG-20261028-An-Agent-Stays-Listed-When-It-Compacts
title: "An agent stays listed when it compacts, and one the sidecar is missing is added back"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0748-An-Agent-Stays-Listed-When-It-Compacts-And-A-Missing-One-Is-Added-Back]]", "[[ISS-0328]]"]
commit: "fd06538"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py", "src/project_os_cockpit/server.py"]
platforms: []
issues: ["[[ISS-0328]]"]
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# An agent stays listed when it compacts, and one the sidecar is missing is added back

## Summary

A background agent no longer disappears from the workers pane when its conversation is compacted. In your-sudoku on 2026-10-28, a general-purpose agent compacted at 13:34 GMT, 50 minutes in, and vanished from the pane while it went on committing ([[ISS-0328]]).

A compacting agent fires Claude Code's `SessionStart` hook with its parent's session id. The sidecar read every `SessionStart` as the session starting again, and cleared every agent the session was running. Nothing listed the agent again afterwards, because only a `SubagentStart` added one.

Now:

- a `SessionStart` from compaction, or one that names an agent, keeps what the session is running; a resume, a clear or a fresh start still empties it;
- a `SessionEnd` that names an agent does not end the session;
- an agent at work that the sidecar does not list is added when its next tool call or compaction names it. Its kind and description come from the event, from the `Agent` call that started it, or from the `.meta.json` file Claude Code writes beside the session's transcript. An agent that has stopped is not added back;
- an agent the sidecar never listed still shows as finished when it stops;
- the sidecar keeps its last 200 hook events and serves them at `GET /api/cockpit/hook-log`, so a worker that goes missing again shows which event dropped it.

## Risk scan

- The meta file is Claude Code's own, undocumented layout (`<session>/subagents/agent-<id>.meta.json`). It falls under [[RISK-0004]] (hook and transcript schema drift): if it moves or changes, an added-back agent shows as a plain agent with no description, and nothing else breaks. Only ids made of letters, digits, `-` and `_` are looked up, and at most 8 KB is read.
- The hook log holds event names, session and agent ids and `source`, nothing a prompt or tool call contained. It is served like the other read endpoints.

## Verification

- `tests/test_agent_survives_compaction.py`, 9 tests: the issue's reproduction; an agent's own compaction; a resume, a clear and a start still emptying the session; an unlisted agent added back with its kind and description from the event, a pending `Agent` call or the meta file; an id that would leave the folder not looked up; a stopped agent not added back; an unlisted stop recorded once; an agent's `SessionEnd`; the hook log and its endpoint.
- 17 mutations each fail a test.
- Python 2425 passed, and one renderer guard from TASK-0744 re-anchored in the same commit (`tests/test_view_landings.py`).

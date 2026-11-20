---
type: "[[task]]"
id: TASK-0831
aliases: ["TASK-0831"]
title: "Each worker card shows how the session's cost splits between the main model and its sub-agents"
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
blocks: ["[[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up]]"]
related: []
tests: ["[[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent]]"]
---

# Each worker card shows how the session's cost splits between the main model and its sub-agents

## Definition of Done
- [ ] The sidecar reads a session's transcript and every `subagents/*.jsonl` beside it, prices each turn with the price table `session_cache.py` already holds, and reports the session's cost by model, split into the main session and its sub-agents.
- [ ] The figures appear on the session's worker entry where the worker cards already read their meters; the field names are written in the task's change note.
- [ ] The worker card for a session (`desktop/src/renderer/worker-cards.ts`) shows the split in one line on the main card, for example "main 71% · sub-agents 29% (Opus 21%, Sonnet 8%)". A session that has used no sub-agent shows "main 100% · no sub-agents": that is the case Edwin most needs to notice. The tooltip gives the estimated amounts.
- [ ] The price table is brought up to date for the current models first (Fable 5.2, Opus 5.5, Sonnet 5.5, with each model's own cache-read rate), because the shares depend on it. On 2026-11-20 it still held the previous generation's prices and one cache-read rate for every model.
- [ ] A session with a hundred sub-agent transcripts is not read again from the start on every poll.
- [ ] The percentages add up to 100% after rounding is shown, and the main session's share matches the cost the card already shows for the session.
- [ ] [[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent|TST-0117]] passes: `.venv/bin/pytest tests/test_session_cost_split.py -q`.
- [ ] The desktop test suite passes.
- [ ] At close-out: a capability-register row in `docs/reference/cockpit-capability-register.md` and a change note, in the same commit (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps
- [ ] Read `src/project_os_cockpit/agent_meters.py` (`agent_transcript`, `meters`, `enrich_agents`) and `session_cache.py`, which already find and price both kinds of transcript.
- [ ] Add the split beside the existing cost; write the pytest cases from fixture transcripts with known token counts on two models.
- [ ] Draw the line on the card; add a desktop test for the line and for its absence.

## Notes
A model name in a transcript is a full ID such as `claude-opus-5-5`; the card shows the family name (Fable, Opus, Sonnet). A sub-agent on the same model as the main session is still counted as a sub-agent.

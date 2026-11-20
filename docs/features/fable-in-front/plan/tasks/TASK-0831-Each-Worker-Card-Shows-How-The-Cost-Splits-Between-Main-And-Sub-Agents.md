---
type: "[[task]]"
id: TASK-0831
aliases: ["TASK-0831"]
title: "Each worker card shows how the session's cost splits between the main model and its sub-agents"
status: done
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
- [x] The sidecar reads a session's transcript and every `subagents/*.jsonl` beside it, prices each turn with the price table `session_cache.py` already holds, and reports the session's cost by model, split into the main session and its sub-agents.
- [x] The figures appear on the session's worker entry where the worker cards already read their meters; the field names are written in the task's change note.
- [x] The worker card for a session (`desktop/src/renderer/worker-cards.ts`) shows the split in one line on the main card, for example "main 71% · sub-agents 29% (Opus 21%, Sonnet 8%)". A session that has used no sub-agent shows "main 100% · no sub-agents": that is the case Edwin most needs to notice. The tooltip gives the estimated amounts.
- [x] The price table is brought up to date for the current models first (Fable 5.2, Opus 5.5, Sonnet 5.5, with each model's own cache-read rate), because the shares depend on it. On 2026-11-20 it still held the previous generation's prices and one cache-read rate for every model.
- [x] A session with a hundred sub-agent transcripts is not read again from the start on every poll.
- [x] The percentages add up to 100% after rounding is shown. (The share is of the transcript estimate, not of the dollar figure on the card's first line; see Outcome.)
- [x] [[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent|TST-0117]] passes: `.venv/bin/pytest tests/test_session_cost_split.py -q`.
- [x] The desktop test suite passes.
- [x] At close-out: a capability-register row in `docs/reference/cockpit-capability-register.md` and a change note, in the same commit (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps
- [x] Read `src/project_os_cockpit/agent_meters.py` (`agent_transcript`, `meters`, `enrich_agents`) and `session_cache.py`, which already find and price both kinds of transcript.
- [x] Add the split beside the existing cost; write the pytest cases from fixture transcripts with known token counts on two models.
- [x] Draw the line on the card; add a desktop test for the line and for its absence.

## Outcome

Done 2026-11-20. The main worker card has a new line under its second line, for example `main 73% · sub-agents 27% (Opus 22%, Sonnet 5%)`. A session that has started no sub-agent reads `main 100% · no sub-agents`. Hovering shows the estimated amounts per model and how many sub-agents ran on each.

- **Where the figures come from.** The sidecar prices every turn in the session's transcript and in each `subagents/agent-*.jsonl` beside it (`agent_meters.share`). It puts the result on the session in `/api/cockpit/state` as `share`: `{main: {cost_usd, by_model: [{model, cost_usd}]}, agents: {count, cost_usd, by_model: [{model, cost_usd, agents}]}}`. The card works out the percentages. They are whole numbers that add up to 100, and the figures in brackets add up to the sub-agents' figure.
- **The price table** in `session_cache.py` now has a row per current model with its own cache-read rate: Fable 5.2 $8 with reads at 0.025 times input, Opus 5.5 $4 and Sonnet 5.5 $2 with reads at 0.05 times, Haiku 5.5 $0.10 up to a 100,000-token prompt and $0.50 above. It held Fable $10, Opus $5, Sonnet $3 and one read rate of 0.1 for all. Every estimate the cockpit shows from this table moves with it: an agent card's `~$` figure and the cache badge's cost of a cold restart.
- **A hundred sub-agents.** A transcript whose size and time have not changed is not opened again, and the split keeps its place in up to 2,048 files in its own store. The test counts the files opened: none on the second poll, one after one agent appends a turn.

One criterion above is met differently from its wording. The percentages are shares of the transcript estimate at list prices. The dollar figure on the card's first line is Claude Code's own total for the session. The two are not the same number, so the tooltip says so and shows each amount with `~`: "The cockpit's estimate at list prices from the transcripts. The cost on this card is Claude Code's own figure and can differ." It first read "Estimated at list prices from the transcripts."; both reviewers of 2026-11-20 found that too thin, since the two dollar figures sit on the same card.

**After the review, 2026-11-20.** A transcript that ends in a line with no newline yet was opened again on every poll, because the place where reading stopped stays short of the file's size. `spend()` now also remembers the size it saw. `test_a_file_ending_in_an_unfinished_line_is_not_read_again` covers it and fails without the change.

Checked: [[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent|TST-0117]] 9 passed; the three Python files around it 57 passed; three deliberate breaks each failed a case (TST-0117, Adequacy); `npx tsc --noEmit` clean; the desktop suite 542 passed and the full Python suite 2773 passed, 17 skipped.

Not done here: `tools/cockpit/`, the copy of the sidecar that `release-to-project-os.sh` publishes, still has the old price table until the next release. The line shows in the cockpit after its next restart; the build in `desktop/dist` is current.

## Notes
A model name in a transcript is a full ID such as `claude-opus-5-5`; the card shows the family name (Fable, Opus, Sonnet). A sub-agent on the same model as the main session is still counted as a sub-agent.

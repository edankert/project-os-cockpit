---
type: "[[task]]"
id: TASK-0700
aliases: ["TASK-0700"]
title: "Each worker row in the Now band shows that worker's context size, cache warm or cold, and cost, and the test run and CI move from the band to the top bar"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["Edwin 2026-10-26: 'This is not working for me, I expected a row per agent where each agent shows the tickets they are working on. Also, each agent should keep track of the context size, cold/warm and the $value like previously. The CI/CD links can maybe be shown somewhere else ???'"]
parent: "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
effort: "M"
due: ""
depends: ["[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]"]
blocks: []
related: ["[[FEAT-0081-What-A-Session-Costs-To-Keep-Alive]]", "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
tests: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
---

# Each worker row shows its context, cache and cost, and CI moves to the top bar

Edwin looked at the Now band on 2026-10-26, after the restart, and it did not give him what he wanted. This task changes three things.

1. **Every worker row carries its own meters again.** The main row shows `ctx 9%`, the cache state (`warm`, `cooling 12m` or `cold · ~$4.10`) and the session's cost, as the strip did before TASK-0692. Each agent row shows the same three for that agent. This reverses FEAT-0163 decision 3's "meters in the panel" (Edwin, 2026-10-25), at Edwin's request.
2. **The test run and CI leave the band.** They move to the right-hand end of the top bar, so they are still visible on every page. Clicking either opens the Tests page, as before.
3. **Line 1 is the trail alone.**

## As reported

> "This is not working for me, I expected a row per agent where each agent shows the tickets they are working on. Also, each agent should keep track of the context size, cold/warm and the $value like previously. The CI/CD links can maybe be shown somewhere else ???"
>
> Edwin, 2026-10-26, in project-os-cockpit.

## What the band showed when he looked

Seen in a separate Electron window against his live sidecar on port 8767, reading only. Line 1 was `PHASE-046 … active ▸ FEAT-0163 … doing  CI ✗ link-check 65c6de9`. Line 2 was `● main · claude  read FEAT-0163`. No agent was running, so there were no agent rows. The main row had no tickets until this session's first Read after the restart, because the stale sidecar before it had never recorded any.

## Where an agent's meters come from

- **The transcript.** Claude Code writes each agent's transcript beside the session's own, as `<session>/subagents/agent-<agent_id>.jsonl`. The agent ID in its name is the one the hooks send (checked 2026-10-26 against agent `a9697bca3c8306f44`, a planner). Every assistant entry carries a `usage` block.
- **Cache state.** `session_cache.live_state` reads it, as it does for the main session.
- **Context size.** This is the last turn's input: cache read, plus cache write, plus uncached input. It is shown as a percentage of the session's context window when the agent runs on the session's model. Otherwise it is shown in tokens (`ctx 227k`), because the window of another model is not known here.
- **Cost.** An estimate summed over every turn: uncached input at the base price, cache reads at 0.1×, cache writes at 2× (1-hour TTL) or 1.25× (5-minute TTL), and output at 5× the base price. It is shown with a `~`, as every figure from the price table is. It is read incrementally, from where the last read stopped, so a long agent transcript is not re-read on every redraw.
- **The main session** keeps its figures from Claude Code's own statusline reading (`session.cost`) and its transcript (`cache`), as before.

## Definition of Done

- [x] `/api/cockpit/state` serves `meters` on each running and just-stopped agent: `{context_tokens, context_pct?, cost_usd, cache}`. An agent with no readable transcript has no `meters`. Every field the route served before keeps its meaning.
- [x] The main row shows ctx, cache and cost; each agent row shows its own, right-aligned before the row's end.
- [x] The ▾ panel no longer repeats the main row's meters. The weight meter went too: it said what ctx says, and its token count is in the ctx and cache tooltips. The panel lists the workers only when more than four run.
- [x] The test run and CI are drawn at the right-hand end of the top bar, with the same rules as before (FEAT-0162 criteria 3 and 4), and not in the band.
- [x] Tests: Python for the agent meters (transcript path, context, cost, incremental read, a missing transcript); node for the rows' meters and for line 1 holding only the trail.
- [x] Seen in a separate Electron window, against a scripted session with agents and against the live sidecar, at a wide and a narrow width.
- [x] FEAT-0163 decision 3 and criteria 11 and 12, FEAT-0162 criteria 3 and 4, TST-0098, TST-0099, the capability register and a change note say what changed.

## Verification (2026-10-26)

- `tests/test_agent_meters.py`, 7 tests: the transcript's path beside the session's, and an agent ID that is not a plain name never becoming one; the context as the last turn's whole input; a percentage only on the session's model; each turn priced once, its last entry winning; the incremental read (an appended turn, a half-written line, a file rewritten shorter); no transcript, no meters; the state route serving an agent's meters.
- `desktop/tests/now-band.test.mjs`: the main row's meters are on the row and not in the panel; the weight is gone and its tokens are in the ctx tooltip; the panel lists workers only when some are hidden; an agent row's meter words; each agent's own meters on its row and none on the main row; line 1 holds the trail alone and the test run and CI are at the right of the top bar.
- Full suites: `pytest` 2352 passed, 13 skipped; node 250 pass.
- Mutations, each caught: eight in `agent_meters.py`, `session_cache.py` and `server.py`, and six in the built `now-band.js` and `renderer.js`.
- Seen in a separate Electron window against a scratch sidecar fed a scripted session with transcripts: three agents, one on `claude-fable-5` (`ctx 190k`) and one stopped (`done`, `cold · ~$0.11`). At 1400 px every row shows its meters and the CI chip sits at the right of the top bar. At 1100 px, dark, the call shortens before the meters. At 760 px with both side panes open the centre pane is 196 px. There the rows keep `ctx`, long kinds shorten, and the CI chip is hidden rather than drawn over the toggle.
- Read only, against Edwin's live sidecar on port 8767 before the change: line 1 was the trail and `CI ✗ link-check 65c6de9`, and the main row read `main · claude  read FEAT-0163`.
- Change note: [[CHG-20261026-Each-Row-Above-The-Terminal-Shows-That-Workers-Context-Cache-And-Cost]].

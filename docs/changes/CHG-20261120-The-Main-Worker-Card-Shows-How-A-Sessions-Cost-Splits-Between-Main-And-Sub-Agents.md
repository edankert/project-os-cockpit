---
type: "[[change]]"
id: CHG-20261120-The-Main-Worker-Card-Shows-How-A-Sessions-Cost-Splits-Between-Main-And-Sub-Agents
title: "The main worker card says how a session's cost splits between the main session and its sub-agents"
status: merged
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/agent_meters.py", "src/project_os_cockpit/session_cache.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/worker-cards.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "tests/test_session_cost_split.py", "tests/test_session_cache.py", "tests/test_agent_meters.py", "desktop/tests/worker-cards.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents]]", "[[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent]]", "[[RISK-0018-A-Fable-Session-That-Keeps-The-Work-Costs-About-Twice-Opus-Alone]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# The main worker card shows how a session's cost splits between main and sub-agents

## Summary

In the right pane, the card for a session's main worker has a new line, for example `main 73% · sub-agents 27% (Opus 22%, Sonnet 5%)`. A session that has done everything itself reads `main 100% · no sub-agents`. That second reading is the one to watch for: a Fable session that keeps the work costs about twice as much as Opus alone ([[RISK-0018-A-Fable-Session-That-Keeps-The-Work-Costs-About-Twice-Opus-Alone|RISK-0018]]).

## What changed

- **The line.** It sits under the card's second line, on main's card only. The figures in brackets are the sub-agents' share by model family, largest first, and they add up to the sub-agents' figure. A family that rounds to 0% is left out of the line. Hovering shows the amounts, for example `The cockpit's estimate at list prices from the transcripts. The cost on this card is Claude Code's own figure and can differ. Main session: ~$5.21 (Fable 5.2). 3 sub-agents: ~$1.98 (Opus 5.5 ~$1.60 in 1, Sonnet 5.5 ~$0.38 in 2).`
- **What it counts.** Every sub-agent the session has run since it started, not only the ones that have a card now. A sub-agent on the same model as the main session still counts as a sub-agent.
- **Where it comes from.** The sidecar prices each turn in the session's transcript and in every sub-agent transcript beside it, and puts the result on the session in `/api/cockpit/state` as `share`: `{main: {cost_usd, by_model: [{model, cost_usd}]}, agents: {count, cost_usd, by_model: [{model, cost_usd, agents}]}}`.
- **The price table.** It now has a row per current model, each with its own cache-read rate: Fable 5.2 $8 per million input tokens with cache reads at 0.025 times that, Opus 5.5 $4 and Sonnet 5.5 $2 with reads at 0.05 times, Haiku 5.5 $0.10 up to a 100,000-token prompt and $0.50 above it. Output is five times input on every row. Before, it held Fable $10, Opus $5, Sonnet $3, and one read rate of 0.1 for every model.

## What you may notice

- **Other estimates moved.** An agent card's `~$` figure and the cache badge's cost of a cold restart come from the same table, so they are lower than yesterday for the same tokens. A cache read on Fable 5.2 is now priced at a quarter of what the table charged before.
- **The percentages are not shares of the dollar figure on the card's first line.** That figure is Claude Code's own total. The split is an estimate from the transcripts at list prices, which is why the tooltip marks every amount with `~`.
- **No line at all** means the sidecar sent no split: the session has no turn yet, its transcript cannot be read, or the sidecar is older than this change.
- **It appears after the cockpit is restarted.** The running app keeps the code it started with.

## Impact

- **Sidecar**: `agent_meters.share` and `enrich_agents`; `ModelPrice`, `model_price`, `read_mult` and `spend()` in `session_cache.py`. `spend()` now also reads a file again from the start when its time changed without it growing, for every caller.
- **Desktop shell**: `workerShareLine` in `renderer/worker-cards.ts`; the `wk-card-share` line in `buildWorkerCard`.
- **Capability register**: `shell.agents.worker-cards` and `api.read.state` gain dated lines.
- **Not changed**: `tools/cockpit/`, the released copy of the sidecar, keeps the old price table until the next `release-to-project-os.sh`.

## Verification

- [[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent|TST-0117]], `.venv/bin/pytest tests/test_session_cost_split.py -q`: 9 passed. One case builds a session with 100 sub-agent transcripts and counts the files opened: none on the second poll, one after one agent appends a turn.
- Three deliberate breaks, one at a time, each failed a case: sub-agent costs left out (4 failed), Fable 5.2's read rate set back to 0.1 (2 failed), an unchanged file opened on every poll (1 failed).
- `tests/test_session_cache.py`, `tests/test_agent_meters.py` and the new file together: 57 passed. Three older tests changed their expected dollars because Opus 5.5 and Sonnet 5 are cheaper in the new table.
- Desktop suite and full Python suite, 2026-11-20: `node --test tests/*.test.mjs` in `desktop/` 542 passed, 0 failed; `.venv/bin/pytest -q` 2773 passed, 17 skipped.

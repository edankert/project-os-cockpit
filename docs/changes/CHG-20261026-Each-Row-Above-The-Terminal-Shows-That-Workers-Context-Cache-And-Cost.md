---
type: "[[change]]"
id: CHG-20261026-Each-Row-Above-The-Terminal-Shows-That-Workers-Context-Cache-And-Cost
title: "Each worker row above the terminal shows that worker's context size, cache state and cost, and the test run and CI move to the top bar"
status: merged
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[TASK-0700-Each-Worker-Row-Shows-Its-Context-Cache-And-Cost-And-CI-Moves-To-The-Top-Bar]]", "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
commit: "2e63a18"
pr: ""
impacts: ["src/project_os_cockpit/agent_meters.py", "src/project_os_cockpit/session_cache.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/now-band.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261025-The-Strip-Above-The-Terminal-Shows-What-Each-Worker-Is-Working-On]]", "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]", "[[FEAT-0081-What-A-Session-Costs-To-Keep-Alive]]"]
---

# Each row above the terminal shows that worker's context, cache and cost

## Summary

Every row in the band above the cockpit's terminal now ends with that worker's context size, cache state and cost. The main row reads `● main · claude  wrote TASK-0700 · read FEAT-0163   ctx 9%  warm  $34.69`. An agent's row reads `planner  wrote TASK-0694  in PHASE-016  Read: FEAT-0164-…   ctx 190k  warm  ~$23.00`. The test run and CI left the band for the right-hand end of the top bar. Edwin asked for both on 2026-10-26, after seeing the band the day before put the meters away in the ▾ panel ("each agent should keep track of the context size, cold/warm and the $value like previously. The CI/CD links can maybe be shown somewhere else").

## What changed

- **The main row** shows `ctx N%`, the cache state (`warm`, `cooling 12m` or `cold · ~$4.10`) and the session's cost again, before the queue button. These are the same figures the strip showed before 2026-10-25, from Claude Code's statusline reading and the session's transcript.
- **Each agent row** ends with the same three meters for that agent. The sidecar reads them from the agent's own transcript, which Claude Code writes as `<session>/subagents/agent-<id>.jsonl`. The context is the last turn's whole input. It is a percentage when the agent runs the session's model, and a token count (`ctx 190k`) on any other model, whose window is not known. The cost is an estimate summed over every turn, so it carries a `~`. A stopped agent's row keeps its meters for its last minute; its cache usually reads `cold`.
- **The test run and CI** are at the right-hand end of the top bar, just left of the right pane's toggle, on every page. They show the same facts at the same times as before, and a click still opens the Tests page. Line 1 of the band is the trail alone.
- **The ▾ panel** no longer shows meters. It lists the workers only when more than four run, so it no longer repeats the rows the band already shows.
- **The weight meter is gone.** It gave the same figure as `ctx` in tokens; that count is now in the ctx and cache tooltips.
- **The sidecar.** In `/api/cockpit/state`, each running and just-stopped agent carries `meters`: `{context_tokens, context_pct?, cost_usd, model, cache}`. `cache` has the shape of the payload's own `cache`. An agent with no readable transcript has no `meters`. `/api/cockpit/sessions` is unchanged, and every field either route served before keeps its meaning.

## What a person notices

- Each row says what that worker costs and whether its cache is still warm, so a long or expensive agent stands out on its own row.
- The CI failure that sat on line 1 (`CI ✗ link-check 65c6de9`) is now at the top right of the window.
- In a narrow centre pane the rows keep `ctx` longest: the cache word goes below about 420 px, then the cost below about 300 px. The test run and CI are cut, then hidden, when the centre pane is too narrow for the top bar's own controls, as in a 760 px window with both side panes open.

## Limits

- **An agent's cost is an estimate.** It is token counts from the transcript times a price table that drifts. Output is priced at five times the input rate for every model family.
- **A transcript is read incrementally.** The sidecar reads only what was appended since its last read. A file that shrank is read again from the start.
- **Nothing here was seen on a real agent in Edwin's window.** The rows were seen against a scripted session with transcripts, in a separate Electron window. TST-0099 steps 2, 4, 5 and 8 are the walk.

## Verification

- `pytest`: 2352 passed, 13 skipped. New: `tests/test_agent_meters.py` (7).
- `node --test tests/*.test.mjs` after `npm run build`: 250 pass. In `now-band.test.mjs`, "the meters are in the ▾ panel" became four tests: the main row's meters, an agent row's meter words, the meters on each agent's row, and line 1 holding the trail alone.
- Mutations, each caught: eight in the sidecar (the model check for a percentage, the agent ID check, last entry wins, a shrunk file re-read, a half-written line, the output price, the uncached input in the context, the route's call) and six in the band.
- Seen at 1400, 1100 and 760 px, light and dark, against a scratch sidecar fed three agents with transcripts. One agent ran another model and one had stopped. The live sidecar was read only, to see what Edwin's band showed beforehand.

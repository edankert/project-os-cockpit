---
type: "[[task]]"
id: TASK-0692
aliases: ["TASK-0692"]
title: "The strip above the terminal is redrawn as the Now trail and one row per worker, at most four"
status: backlog
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]", "Edwin 2026-10-25: '1. agree, meters in the panel'"]
parent: "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
effort: "L"
due: ""
depends: ["[[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]]", "[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]"]
blocks: ["[[TASK-0693-The-Now-Bands-Promises-Are-Proved-And-The-Register-Updated]]", "[[TASK-0695-The-Overviews-One-Line-Now-Band-Goes]]"]
related: ["[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]", "[[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model]]"]
tests: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
---

# The strip is redrawn as the Now trail and one row per worker

The two rows above the terminal, `#project-row` and `#agent-strip`, become one band: the trail line, then one row per worker. Edwin answered what stays and what goes on 2026-10-25 (FEAT-0163, decisions 3 to 6), so nothing waits on him.

## Definition of Done

- [ ] Line 1 draws TASK-0691's trail with titles and status chips, the way `buildFocusBand` draws the overview's, and the dim `focus is <ID> ↗` tag when the Now item is not the focus item. Each element opens its note.
- [ ] The main row: the state dot without words, `main` and the agent's name, the main session's tickets newest first, each marked read, written or created, the `undocumented` chip and the queue button. No current call.
- [ ] One row per running agent: its kind, its tickets marked the same way, and the call it runs now in its own words (`running.words`). A finished agent's row stays about a minute marked done.
- [ ] An agent row whose tickets are in another phase or feature says so (`in PHASE-016`).
- [ ] At most 4 worker rows; a fifth worker turns the last into `+N more`, which opens the ▾ panel listing every worker.
- [ ] The test run and CI, as FEAT-0162 draws them (`project-row.ts`), stay on the band.
- [ ] Gone from the strip: last prompt text, session-state words, the wrong-model warning, the validator error and review-stale counts, the needs-you counts here and in other projects, the uncommitted and unpushed counts, the routing hint, the in-flight boxes and the agent-kind chip.
- [ ] In the ▾ panel: the context %, weight, cache and cost meters and the rate-limit pip.
- [ ] The band shows whenever a workspace is open; the worker rows only while a session is live.
- [ ] Renderer tests (`node --test` after `npm run build`): the trail and its tag; tickets on the right row; the 4-row limit; the done row's expiry; each removed item absent; the meters in the panel. A mutation that puts an agent's ticket on the main row fails a test.

## Steps

- [ ] Read the current strip code (`renderer.ts` around the agent strip, `project-row.ts`, `index.html` `#project-row`, `#agent-strip`, `#agent-strip-detail`).
- [ ] Draw the band from `/api/cockpit/state` and the existing project-row request; redraw on the same events the strip redraws on today.
- [ ] Remove the dropped elements and their CSS; move the meters into the panel.
- [ ] Check the band's height against the terminal at the narrow window width; say what is left out first when it is too narrow.

## Notes

- Dropping the wrong-model warning reverses TASK-0687's strip warning. The sidecar keeps serving `model_warning`, and project-os's warning row in the terminal still draws it (FEAT-0163, impact analysis item 2).
- `project_row.py` may serve facts the band no longer draws (needs-you, validator counts, routing hint). Leave the route answering them unless nothing else reads it; check Deck's adoption table before removing a field.

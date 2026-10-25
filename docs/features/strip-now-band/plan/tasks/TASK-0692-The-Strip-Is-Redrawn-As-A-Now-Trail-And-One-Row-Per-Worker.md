---
type: "[[task]]"
id: TASK-0692
aliases: ["TASK-0692"]
title: "The strip above the terminal is redrawn as the Now trail and one row per worker, at most four"
status: done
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

- [x] Line 1 draws TASK-0691's trail with titles and status chips, the way `buildFocusBand` draws the overview's, and the dim `focus is <ID> ↗` tag when the Now item is not the focus item. Each element opens its note.
- [x] The main row: the state dot without words, `main` and the agent's name, the main session's tickets newest first, each marked read, written or created, the `undocumented` chip and the queue button. No current call.
- [x] One row per running agent: its kind, its tickets marked the same way, and the call it runs now in its own words (`running.words`). A finished agent's row stays about a minute marked done.
- [x] An agent row whose tickets are in another phase or feature says so (`in PHASE-016`).
- [x] At most 4 worker rows; a fifth worker turns the last into `+N more`, which opens the ▾ panel listing every worker.
- [x] The test run and CI, as FEAT-0162 draws them (`project-row.ts`), stay on the band.
- [x] Gone from the strip: last prompt text, session-state words, the wrong-model warning, the validator error and review-stale counts, the needs-you counts here and in other projects, the uncommitted and unpushed counts, the routing hint, the in-flight boxes and the agent-kind chip.
- [x] In the ▾ panel: the context %, weight, cache and cost meters. The rate-limit pip was already gone from the strip (see Verification).
- [x] The band shows whenever a workspace is open; the worker rows only while a session is live.
- [x] Renderer tests (`node --test` after `npm run build`): the trail and its tag; tickets on the right row; the 4-row limit; the done row's expiry; each removed item absent; the meters in the panel. A mutation that puts an agent's ticket on the main row fails a test.

## Steps

- [x] Read the current strip code (`renderer.ts` around the agent strip, `project-row.ts`, `index.html` `#project-row`, `#agent-strip`, `#agent-strip-detail`).
- [x] Draw the band from `/api/cockpit/state` and the existing project-row request; redraw on the same events the strip redraws on today.
- [x] Remove the dropped elements and their CSS; move the meters into the panel.
- [x] Check the band's height against the terminal at the narrow window width; say what is left out first when it is too narrow.

## Notes

- Dropping the wrong-model warning reverses TASK-0687's strip warning. The sidecar keeps serving `model_warning`, and project-os's warning row in the terminal still draws it (FEAT-0163, impact analysis item 2).
- `project_row.py` may serve facts the band no longer draws (needs-you, validator counts, routing hint). Leave the route answering them unless nothing else reads it; check Deck's adoption table before removing a field.

## Verification (2026-10-25)

- **What is on screen.** Line 1: the trail (phase ▸ feature ▸ item, each a chip with its ID, title and status that opens its note), the dim `focus is TASK-0690 ↗` tag when the session works off the focus item, then the test run and CI, then the ▾ caret. Below it, the main row (state dot, `main · claude`, the tickets it created, wrote and read, newest first, the `undocumented` chip and the queue button) and one row per agent (its kind, its tickets, `in PHASE-016` when its tickets are elsewhere, and the call it runs now, or `done`).
- **Built as** `desktop/src/renderer/now-band.ts`, which decides what each row says, and the band section of `renderer.ts`, which lays it out. `project-row.ts` now keeps only the test run and CI. `index.html` holds the band, and the meters sit at the top of `#agent-strip-detail`, above `#agent-strip-detail-body`.
- **Tests.** `node --test tests/*.test.mjs` after `npm run build`: 246 pass. New: `now-band.test.mjs` (11). Rewritten: `project-row.test.mjs`. Removed with the code they tested: `model-warning.test.mjs` (TASK-0687's strip warning) and `session-agents.test.mjs` (TASK-0689's agent-kind chip). Eight mutations of the built `now-band.js` were each caught, including an agent's tickets put on the main row, a fifth row allowed, a done row kept past its minute, and the focus tag drawn while on the focus item. Two survived the first run and their tests were strengthened. The Python suite: 2345 passed, 13 skipped.
- **Seen in a separate Electron instance** (light and dark at 1100, 1400 and 1800 px, and 760 px), against a scratch sidecar on a copy of these docs, fed a live session with four agents, then six. The screenshots are not kept. Edwin's window was not touched.

**Three changes the screenshots made.**

1. *An agent touching the trail is not "elsewhere".* A reviewer that read FEAT-0163 and ADR-0044 was labelled `in PHASE-016`, because ADR-0044's `phase:` is PHASE-016. `now_trail._agents_elsewhere` now leaves out an agent with any ticket on the trail. `test_an_agent_in_another_phase_is_named_and_one_on_the_trail_is_not` covers it.
2. *A file tool's call reads as the file's name.* `running.words` for a Read is the whole absolute path, which filled the row; `runningText` now shows its last segment.
3. *The trail's titles are sized in code, not CSS.* With three chips in the terminal's column (632 px at a 1400 px window), flex shrinking either squeezed every title to nothing or let the chips overlap. `fitNowTrail` measures the room left after the IDs and statuses and shares it out (`trailTitleWidths`). The item's title counts twice, and a title whose share would be under 60 px gets none.

**What goes first when it is too narrow.** The phase title, then the feature title, then the focus tag (when the titles would have under 160 px), then the item's title. The IDs and statuses stay until the trail itself is clipped. The test run and CI are never dropped. At a 760 px window the terminal's column is about 200 px, and line 1 shows only CI.

**Height.** The band is 46 px with the main session alone and 114 px with four worker rows, against 50 px for the two rows before. So a session running three agents takes about 64 px more from the terminal than the old strip did.

**Not done as written.**

- *The rate-limit pip.* It left the strip in FEAT-0035 (TASK-0160) for the account budget block in the left pane, so there was nothing to move into the panel.
- *The other projects' needs-you count.* The band no longer reads it, but `needs.others` (`ipc/needs-elsewhere.ts`, `preload.ts`) still answers it, and its test in `project-row.test.mjs` still passes. Nothing else reads it. Removing it is a follow-up, not this task.
- *The sidecar's project-row route* still serves the focus, validator, needs-you and routing facts. Leaving it alone is what the task said to do; whether Deck reads them is TASK-0693's register check.

**Also added.** `/api/cockpit/state` gives each ticket its `title` and `status` from the index (`now_trail.enrich_tickets`), for the ticket tooltips. `test_tickets_carry_their_title_and_status` covers it.

**Added after Edwin's first look (2026-10-25).** Edwin saw agent rows with only their calls, and no trail. His window had been reloaded onto the new renderer, but its sidecars dated from 2026-10-24 13:39 (`/api/cockpit/runtime`: `sidecar_stale: true`), so `/api/cockpit/state` carried no `now` and no `tickets`. The band drew an empty line 1 and gave no reason. Line 1 now says the sidecar is older than the band and to restart the cockpit (`nowBandSidecarTooOld`: the payload has no `now` field at all; a current sidecar sends `null`). `now-band.test.mjs` covers it; node 247 pass.

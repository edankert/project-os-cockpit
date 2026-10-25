---
type: "[[task]]"
id: TASK-0693
aliases: ["TASK-0693"]
title: "The Now band's promises are proved, the capability register updated and the change note written"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
parent: "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
effort: "S"
due: ""
depends: ["[[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]]", "[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]", "[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]"]
blocks: []
related: ["[[TASK-0686-The-Project-Rows-Promises-Are-Proved-And-The-Register-Updated]]"]
tests: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
---

# The Now band's promises are proved and the register updated

Close-out work for FEAT-0163: each criterion proved, the records that describe the strip brought up to date, and the change note.

## Definition of Done

- [x] Each of FEAT-0163's 13 criteria is ticked with the test or observation that proves it, in the feature's Verification section.
- [x] `docs/reference/cockpit-capability-register.md`: `shell.agents.strip` and `shell.agents.project-row` describe the band; `api.read.agents` names the new ticket and Now fields, in the change note's commit.
- [x] A change note `docs/changes/CHG-YYYYMMDD-…md` that names the known limit (reads through Bash are not seen) and the reversal of TASK-0687's strip warning.
- [x] PHASE-046's exit criterion about the strip is rewritten to the trail and worker rows.
- [x] FEAT-0162 criteria 1, 2, 10 and 11 are marked retired by FEAT-0163, and TST-0098's steps for them are marked not to walk.
- [x] TST-0064 is re-read against the new band and changed if it no longer matches.
- [x] TST-0099 is matched to what was built and moved from `draft` to `active`.

## Verification (2026-10-25)

- FEAT-0163's Verification section names the proof for each of the 13 criteria, and what is left for the TST-0099 walk.
- The register's `shell.agents.strip`, `shell.agents.project-row`, `api.read.agents` and `api.read.state` rows have dated lines, plus a change-log line. The code cells now name `renderer/now-band.ts`, and the project row's cell no longer names `ipc/needs-others.ts`.
- [[CHG-20261025-The-Strip-Above-The-Terminal-Shows-What-Each-Worker-Is-Working-On]] names the shell-read limit and the reversal of TASK-0687's strip warning.
- PHASE-046's strip criterion is rewritten to the trail and the worker rows, and still unticked: it waits for the TST-0098 and TST-0099 walks.
- FEAT-0162 criteria 1, 2, 10 and 11 are marked retired, and 5 half retired. TST-0098 marks the matching parts of steps 1, 6, 9 and 11 do not walk.
- TST-0064 still holds; it gained a dated line saying what "the activity strip fills" now means.
- TST-0099 is `active`. It gained step 8 (the narrow window) and the exceptions found in building: no pill-shaped statuses on the band, the rate-limit pip in the left pane, and an agent touching the trail not named as elsewhere.

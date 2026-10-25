---
type: "[[task]]"
id: TASK-0693
aliases: ["TASK-0693"]
title: "The Now band's promises are proved, the capability register updated and the change note written"
status: backlog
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

- [ ] Each of FEAT-0163's 13 criteria is ticked with the test or observation that proves it, in the feature's Verification section.
- [ ] `docs/reference/cockpit-capability-register.md`: `shell.agents.strip` and `shell.agents.project-row` describe the band; `api.read.agents` names the new ticket and Now fields, in the change note's commit.
- [ ] A change note `docs/changes/CHG-YYYYMMDD-…md` that names the known limit (reads through Bash are not seen) and the reversal of TASK-0687's strip warning.
- [ ] PHASE-046's exit criterion about the strip is rewritten to the trail and worker rows.
- [ ] FEAT-0162 criteria 1, 2, 10 and 11 are marked retired by FEAT-0163, and TST-0098's steps for them are marked not to walk.
- [ ] TST-0064 is re-read against the new band and changed if it no longer matches.
- [ ] TST-0099 is matched to what was built and moved from `draft` to `active`.

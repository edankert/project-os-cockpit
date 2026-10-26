---
type: "[[task]]"
id: TASK-0696
aliases: ["TASK-0696"]
title: "The overview's new phase section is proved, the capability register updated and the change note written"
status: superseded
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
parent: "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
effort: "S"
due: ""
depends: ["[[TASK-0694-The-Overview-Shows-The-Now-Phase-Then-The-Other-Phases-By-Status]]", "[[TASK-0695-The-Overviews-One-Line-Now-Band-Goes]]"]
blocks: []
related: []
superseded_by: "[[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature]]"
tests: ["[[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
---

# The overview's new phase section is proved and the register updated

> [!warning] Superseded 2026-10-26 by [[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature|TASK-0713]]
> FEAT-0164 is cancelled because DES-0017 replaces its layout. This task was never started.

Close-out work for FEAT-0164.

## Definition of Done

- [ ] Each of FEAT-0164's 8 criteria is ticked with its proof in the feature's Verification section.
- [ ] `shell.pages.overview` in `docs/reference/cockpit-capability-register.md` describes the new order, in the change note's commit.
- [ ] A change note `docs/changes/CHG-YYYYMMDD-…md`.
- [ ] The overview is looked at on at least two repos with phases (this one and your-sudoku, whose focus phase PHASE-0010 sat below PHASE-0009) and one without.
- [ ] TST-0100 is matched to what was built and moved from `draft` to `active`.
- [ ] PHASE-016's exit criterion for FEAT-0164 is ticked with evidence.

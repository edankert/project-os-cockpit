---
type: "[[task]]"
id: TASK-0698
aliases: ["TASK-0698"]
title: "Needs you is drawn by phase in the left pane and on the overview, with a planned phase's decisions folded and a Whole project group always shown"
status: backlog
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
parent: "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
effort: "M"
due: ""
depends: ["[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]", "[[TASK-0694-The-Overview-Shows-The-Now-Phase-Then-The-Other-Phases-By-Status]]"]
blocks: ["[[TASK-0699-Needs-You-By-Phase-Is-Proved-And-The-Register-Updated]]"]
related: []
tests: ["[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---

# Needs you is drawn by phase

The left pane's Needs you list and the overview draw the groups TASK-0697 serves.

## Definition of Done

- [ ] The left pane's Needs you list shows a Whole project group first, then one group per active phase, then each planned phase's resting decisions folded as "waiting for a later phase · N". Permission approvals stay at the top, as today.
- [ ] On the overview, the Now phase's Needs you group lists its decisions; each other active phase's row shows its count; each planned phase in the dim list shows "waiting for a later phase · N" when it has any, folded.
- [ ] The Whole project group is on the overview too, near the Now phase, and always shown when it has items.
- [ ] Badge numbers match the counted items, not the resting ones.
- [ ] Renderer tests for each group and for the fold.

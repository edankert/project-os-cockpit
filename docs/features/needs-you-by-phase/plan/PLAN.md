---
type: "[[plan]]"
title: "Delivery plan: Needs you by phase"
status: draft
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"]
implements: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
related: ["[[PHASE-016-The-Overview-Answers-Questions]]", "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: Needs you by phase

The sidecar gives each owed decision its phase and rests the ones for planned phases; then the Needs you list and the overview draw them by phase. Three tasks. Nothing waits on Edwin.

## Delivery sequence

1. [[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases|TASK-0697]]: `obligations.py` attributes phases, applies ADR-0044 after ADR-0028's rule, and serves each item's phase and group.
2. [[TASK-0698-Needs-You-Is-Drawn-By-Phase|TASK-0698]]: the left pane's Needs you list and the overview draw the groups.
3. [[TASK-0699-Needs-You-By-Phase-Is-Proved-And-The-Register-Updated|TASK-0699]]: criteria proved, register, change note, TST-0101 activated.

## Dependencies

- **Hard:** TASK-0698 needs TASK-0697, and FEAT-0164's TASK-0694 for the overview's phase sections.
- **Soft:** none.

## Open questions

None. The planner's two defaults are FEAT-0165 decisions 2 and 3.

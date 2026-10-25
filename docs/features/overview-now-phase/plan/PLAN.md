---
type: "[[plan]]"
title: "Delivery plan: the overview leads with the phase being worked on"
status: draft
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]", "Edwin 2026-10-25, quoted in the feature note"]
implements: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
related: ["[[PHASE-016-The-Overview-Answers-Questions]]", "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]", "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the overview's new phase section

The overview's Phases section is rebuilt around the Now phase, and the one-line Now band is removed once the strip carries the trail. Three tasks. Nothing waits on Edwin.

## Delivery sequence

1. [[TASK-0694-The-Overview-Shows-The-Now-Phase-Then-The-Other-Phases-By-Status|TASK-0694]]: the phase section shows the Now phase with its items, then the other active phases one row each, planned dim, completed folded. Adds requirements to the stats payload if they are missing.
2. [[TASK-0695-The-Overviews-One-Line-Now-Band-Goes|TASK-0695]]: the one-line Now band goes from the overview.
3. [[TASK-0696-The-Overviews-Phase-Section-Is-Proved-And-The-Register-Updated|TASK-0696]]: criteria proved, register, change note, TST-0100 activated.

## Dependencies

- **Hard:** TASK-0694 needs FEAT-0163's TASK-0691 for the Now item. TASK-0695 needs FEAT-0163's TASK-0692, so the trail is never on neither surface.
- **Soft:** FEAT-0165's TASK-0698 draws Needs you by phase into the sections this task builds; build TASK-0694 first.

## Open questions

None.

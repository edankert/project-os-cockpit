---
type: "[[plan]]"
title: "Delivery plan: the overview shows the phases on the left and the workers in the centre"
status: draft
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
implements: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
related: ["[[PHASE-045-The-Cockpit-In-Layers]]", "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the new overview

Five tasks, one per part of plate 1, with the commit grouping's data before the section that draws it. FEAT-0165's TASK-0698 slots in after TASK-0709. The full order is in [[PHASE-045-The-Cockpit-In-Layers|PHASE-045]], "DES-0017's build order".

## Delivery sequence

1. [[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases|TASK-0709]]: the left pane lists the active phases, then folded Planned and Completed lines.
2. [[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail|TASK-0710]]: the old sections leave; Now, in detail.
3. [[TASK-0711-The-Overview-Shows-Where-The-Workers-Are|TASK-0711]]: Where the workers are.
4. [[TASK-0712-The-Sidecar-Groups-The-Commits-Since-The-Last-Push-By-Feature|TASK-0712]]: the sidecar groups the commits not pushed by feature. Python; new data.
5. [[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature|TASK-0713]]: Since the last push; FEAT-0168 proved and TST-0104 activated.

## Dependencies

- **Hard:** TASK-0709 needs the worker colours from FEAT-0167's TASK-0703. TASK-0710 needs the squares and each worker's note and feature (TASK-0705). *(TASK-0704, Claude Code's to-do list, was retired on 2026-10-27.)*
- **Soft:** TASK-0712 depends on nothing and can be built at any time.

## Open questions

FEAT-0168 open question 1: do the Since you looked digest and the history tile leave the overview?

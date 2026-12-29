---
type: "[[plan]]"
title: "Plan: the cockpit shows when each project will need you again"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
implements: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
related: ["[[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]"]
---

# Plan: the cockpit shows when each project will need you again

## Delivery sequence

1. [[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate|TASK-0847]]: the sidecar reads the estimate and serves it.
2. [[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again|TASK-0848]]: both cards draw it; the register row and the change note.
3. Edwin rebuilds and restarts the cockpit, then runs [[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again|TST-0125]]. No agent stops or restarts the running cockpit. The independent review follows.

## Dependencies

- **Hard:** the file format in [[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]. A fixture file is enough to build against.
- **Hard, for the acceptance check only:** the template sync that brings `estimate.py` and the mod.

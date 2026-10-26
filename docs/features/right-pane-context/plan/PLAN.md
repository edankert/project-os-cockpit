---
type: "[[plan]]"
title: "Delivery plan: the right pane shows one note's context on every page"
status: draft
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
implements: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
related: ["[[PHASE-045-The-Cockpit-In-Layers]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: one note's context on every page

Two tasks. The first is the first step of DES-0017's whole build; the full order is in [[PHASE-045-The-Cockpit-In-Layers|PHASE-045]], "DES-0017's build order".

## Delivery sequence

1. [[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is|TASK-0702]]: the context on every page, main's note on the overview, the first line, the record column gone. Renderer only.
2. [[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line|TASK-0708]]: the finished rows fold into one line; FEAT-0166 proved and TST-0102 activated.

## Dependencies

- **Hard:** TASK-0702 needs the Now item from [[TASK-0691]] (done). TASK-0708 needs FEAT-0167's square drawing ([[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares|TASK-0705]]).
- **Soft:** FEAT-0167's TASK-0703 builds on TASK-0702 to switch the context by a click on a worker card.

## Open questions

None.

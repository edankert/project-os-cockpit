---
type: "[[plan]]"
title: "Delivery plan: each project card carries its own CI and workers"
status: draft
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
implements: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
related: ["[[PHASE-045-The-Cockpit-In-Layers]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the project cards, the top bar and the footer

Four tasks. The cards come before the top bar loses CI and the test run, so neither is ever off the screen. The full order is in [[PHASE-045-The-Cockpit-In-Layers|PHASE-045]], "DES-0017's build order".

## Delivery sequence

1. [[TASK-0714-The-Shell-Reads-Each-Projects-Health-Line|TASK-0714]]: the shell gathers each project's health line, workers and cost. New data.
2. [[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health|TASK-0715]]: the projects panel with prompts first and four-line cards.
3. [[TASK-0716-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search|TASK-0716]]: CI, the test run and the push badge leave the top bar.
4. [[TASK-0717-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes|TASK-0717]]: the footer; FEAT-0169 proved and TST-0105 activated.

## Dependencies

- **Hard:** TASK-0715 needs the worker colours from FEAT-0167's TASK-0703. TASK-0716 needs FEAT-0165's [[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases|TASK-0697]] for the badge rule.
- **Soft:** TASK-0714 depends on nothing.

## Open questions

The push badge waits on FEAT-0165 open question 1.

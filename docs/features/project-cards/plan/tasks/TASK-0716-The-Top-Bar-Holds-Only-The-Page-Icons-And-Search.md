---
type: "[[task]]"
id: TASK-0716
aliases: ["TASK-0716"]
title: "The top bar holds only the page icons and the search box: CI and the test run leave for the project cards, and no page badge counts commits not pushed"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: ["[[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health]]", "[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]"]
blocks: ["[[TASK-0717-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes]]"]
related: []
tests: ["[[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
---

# The top bar holds only the page icons and the search box: CI and the test run leave for the project cards, and no page badge counts commits not pushed

The top bar loses what TASK-0700 put there, now that each project's card carries it. The push badge goes too: Edwin answered FEAT-0165 open question 1 with (a) on 2026-10-26 ([[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]).

## Definition of Done

- [x] The CI and test-run chips leave the top bar, with their code and tests, once TASK-0715's cards show both. *Evidence:* `#project-row`, `project-row.ts`, its draw and refresh code in `renderer.ts`, its CSS and `project-row.test.mjs` are gone; its one test of the shell's other-projects count moved to `needs-others.test.mjs`. The right side cell stays, empty, so the controls stay centred.
- [x] Each page badge counts only that page's counted waiting items (FEAT-0165's rule). *Evidence:* already true in the sidecar since TASK-0697. `refreshObligationBadges` draws `views` as served; `top-bar.test.mjs` checks each badge equals its view and the badges add up to `total`. Live: overview 2, intent 2, issues 3, total 7.
- [x] The overview's badge for commits not pushed is removed ([[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]). *Evidence:* already done by TASK-0697 (`counts=False` on both publication kinds). Live: 74 commits not pushed sit in `not_counted` and the overview badge reads 2. `top-bar.test.mjs` checks served uncounted rows add no badge.
- [x] Renderer tests: no CI or test-run chip; badges equal to the waiting items; no push badge. *Evidence:* `desktop/tests/top-bar.test.mjs`, 2 tests; 4 mutations each failed a test.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets the top bar's rows updated, and TASK-0700's top-bar placement marked retired, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* `shell.agents.project-row`, which held TASK-0700's top-bar placement, is retired, with a log line; [[CHG-20261027-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]].

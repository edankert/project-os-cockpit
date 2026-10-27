---
type: "[[task]]"
id: TASK-0715
aliases: ["TASK-0715"]
title: "The projects panel shows permission prompts first, naming their project, then one card per project with its workers and cost, their summary, the since-line and the health line"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "M"
due: ""
depends: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]", "[[TASK-0714-The-Shell-Reads-Each-Projects-Health-Line]]"]
blocks: ["[[TASK-0716-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]]"]
related: []
tests: ["[[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
---

# The projects panel shows permission prompts first, naming their project, then one card per project with its workers and cost, their summary, the since-line and the health line

The left pane's activity panel becomes the projects panel of DES-0017, with each card in four lines.

## Definition of Done

- [x] Permission prompts come first, from every project, each naming the worker, the command, how long it has waited and its project, with FEAT-0159's Allow and Deny. *Evidence:* `paintAttention` draws the prompts before the cards; each reads "planner wants to run · 40 s", then the project, the command and the buttons (`project-cards.test.mjs`, first test). The buttons are FEAT-0159's as built, labelled Approve and Deny since TASK-0670; this task did not rename them.
- [x] One card per project. Line 1: the name, a dot per worker, the total cost and today's ✕ dismiss. Line 2: the workers' summary, or the agent state for a project with no workers. Line 3: today's since-line. Line 4: the health line from TASK-0714. *Evidence:* `buildAttentionRow` draws the four lines from `projectHealth` (`project-cards.test.mjs`, second test). A project earns a card on today's terms, or for a worker at work or a failed CI run (sixth test); a quiet green project does not, so the panel is not twelve cards long.
- [x] Clicking the since-line opens that project's History page, where the Since you looked digest and its Caught up button are (Edwin's answer to FEAT-0168 open question 1, 2026-10-27; [[TASK-0721]]). *Evidence:* the since-line's click opens the project and then `~history`, and stops before the card's own click (third test).
- [x] A failed CI run gives the card a red left edge; the open project's card has a blue outline; clicking a card opens the project, as today. *Evidence:* `ci-failed` and `is-open` classes (fourth test); a project card opens the overview, the other kinds where they did.
- [x] "N finished today · sessions ›" stays under the cards. *Evidence:* unchanged; the first test checks it is still the panel's last row.
- [x] The panel's heading is not "Needs you" (FEAT-0169, decision 3). *Evidence:* it reads "Projects", DES-0017's name.
- [x] Renderer tests: prompts first with their project; each line; the red edge; the blue outline; the dismiss lasting until something changes, as today. *Evidence:* `desktop/tests/project-cards.test.mjs`, 6 tests; 29 mutations each failed a test.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the projects panel, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* `shell.projects.panel` is new and `shell.agents.attention` is retired into it, with a log line; [[CHG-20261027-The-Projects-Panel-Shows-Each-Projects-Workers-And-Health]].

## Steps

- [x] Read the `ws-attention` row builder (around line 17164) before changing it; keep the since-line and dismiss code.

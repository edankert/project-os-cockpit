---
type: "[[task]]"
id: TASK-0715
aliases: ["TASK-0715"]
title: "The projects panel shows permission prompts first, naming their project, then one card per project with its workers and cost, their summary, the since-line and the health line"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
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

- [ ] Permission prompts come first, from every project, each naming the worker, the command, how long it has waited and its project, with FEAT-0159's Allow and Deny.
- [ ] One card per project. Line 1: the name, a dot per worker, the total cost and today's ✕ dismiss. Line 2: the workers' summary, or the agent state for a project with no workers. Line 3: today's since-line. Line 4: the health line from TASK-0714.
- [ ] Clicking the since-line opens that project's History page, where the Since you looked digest and its Caught up button are (Edwin's answer to FEAT-0168 open question 1, 2026-10-27; [[TASK-0721]]).
- [ ] A failed CI run gives the card a red left edge; the open project's card has a blue outline; clicking a card opens the project, as today.
- [ ] "N finished today · sessions ›" stays under the cards.
- [ ] The panel's heading is not "Needs you" (FEAT-0169, decision 3).
- [ ] Renderer tests: prompts first with their project; each line; the red edge; the blue outline; the dismiss lasting until something changes, as today.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the projects panel, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read the `ws-attention` row builder (around line 17164) before changing it; keep the since-line and dismiss code.

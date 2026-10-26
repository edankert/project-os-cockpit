---
type: "[[test]]"
id: TST-0105
aliases: ["TST-0105"]
title: "Each project card carries its workers and health, the top bar holds pages and search, the footer shows usage"
status: draft
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
scope: feature
level: acceptance
entrypoint: "The left pane's projects panel, the top bar and the footer"
command: ""
last_verified: ""
covers: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
issues: []
tasks: ["[[TASK-0714-The-Shell-Reads-Each-Projects-Health-Line]]", "[[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health]]", "[[TASK-0716-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]]", "[[TASK-0717-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
area: ""
after: ["[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
tags: [test, acceptance, projects, top-bar, footer]
---

# Each project card carries its workers and health, the top bar holds pages and search, the footer shows usage

## Purpose

Confirms what FEAT-0169 promises: each fact sits on the card of the project it belongs to, and the top bar and footer hold what DES-0017 gives them.

## Setup

- The cockpit app restarted on a build with TASK-0714 to TASK-0717.
- Two projects open with Claude sessions; one with files not committed and commits not pushed; one whose last CI run failed, if any.

## Steps

1. Read the projects panel on the overview of the first project.
2. In the second project's session, trigger a permission prompt; read the panel from the first project.
3. Answer it with Allow from the panel.
4. Read the top bar and the footer.
5. Restart one sidecar from an older build, if one is at hand, and read its card.

## Expect

- Step 1: each card's line 1 has the name, worker dots, total cost and ✕.
- Step 1: line 2 summarises its workers, or gives its agent state; line 3 is the since-line.
- Step 1: line 4 shows CI, the test run, files not committed and commits not pushed.
- Step 1: the failed-CI card has a red left edge, and the open project's card a blue outline.
- Step 2: the prompt leads the panel, naming the worker, the command, its wait and the second project, with Allow and Deny.
- Step 3: the session continues as with FEAT-0159's Allow.
- Step 4: the top bar has only the page icons and search, and no badge counts commits not pushed.
- Step 4: the footer shows the sidecar's state and route on the left, and three usage bars with percentages on the right.
- Step 4: the left pane has no Usage block.
- Step 5: the card says "restart to update".

## Not this check

- Which decisions count on the badges: [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]].

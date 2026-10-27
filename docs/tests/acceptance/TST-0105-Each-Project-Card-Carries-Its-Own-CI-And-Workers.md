---
type: "[[test]]"
id: TST-0105
aliases: ["TST-0105"]
title: "Each project card carries its workers and health, the top bar holds pages and search, the footer shows usage"
status: active
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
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
- A third project with nothing to say: no session, CI green, nothing to commit or push.

## Steps

1. Read the projects panel on the overview of the first project.
2. Click a card's since-line.
3. In the second project's session, trigger a permission prompt; read the panel from the first project.
4. Answer it with Approve from the panel.
5. Read the top bar and the footer.
6. With a project's sidecar running, edit and save any `.py` file under `src/project_os_cockpit/`, then read that project's card within 15 seconds.

## Expect

- Step 1: the panel is headed Projects. Each card's line 1 has the name, a dot per working worker, the total cost and ✕.
- Step 1: line 2 summarises its workers, or gives the agent state when there are none; line 3 is the since-line.
- Step 1: line 4 shows CI, the test run, files not committed and commits not pushed, as each project's own sidecar and git report them.
- Step 1: the failed-CI card has a red left edge, and the open project's card a blue outline.
- Step 1: the third project has no card.
- Step 2: that project's History page opens, with Since you looked and Caught up at its top.
- Step 3: the prompt leads the panel: "planner wants to run" or "main wants to run", its wait, the second project's name and the command.
- Step 4: the session continues as with FEAT-0159's Approve.
- Step 5: the top bar has no CI or test run, and no badge counts commits not pushed.
- Step 5: the footer shows the sidecar's state and route on the left, and three usage bars with percentages on the right.
- Step 5: an account with no Codex reading shows its bar as "–", not 0%. The left pane has no Usage block.
- Step 6: the card's health line ends with "↻ restart to update".

## Not this check

- Which decisions count on the badges: [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]].

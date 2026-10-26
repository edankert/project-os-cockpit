---
type: "[[test]]"
id: TST-0100
aliases: ["TST-0100"]
title: "The overview leads with the phase being worked on and its items, then the other active phases one row each, the planned phases dim and the completed phases folded"
status: retired
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
scope: feature
level: acceptance
entrypoint: "The project overview (~overview) in the cockpit window"
command: ""
last_verified: ""
covers: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
issues: []
tasks: ["[[TASK-0694-The-Overview-Shows-The-Now-Phase-Then-The-Other-Phases-By-Status]]", "[[TASK-0695-The-Overviews-One-Line-Now-Band-Goes]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
area: ""
after: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
tags: [test, acceptance, overview, phases]
---

# The overview leads with the phase being worked on

> [!warning] Retired 2026-10-26, never run
> Its subject, FEAT-0164, is cancelled: DES-0017 replaces the layout this check describes. The overview's new check is [[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|TST-0104]].

## Purpose

Confirms what FEAT-0164 promises: the overview shows the digest and the six tiles first, then the phase being worked on with its items by name, then the other active phases, the planned phases and the completed phases, each shown differently; and the one-line Now band is gone.

## Setup

- The cockpit app restarted on a build with TASK-0694 and TASK-0695.
- Workspaces: project-os-cockpit (several active phases), your-sudoku (focus phase PHASE-0010 sorts below active PHASE-0009 by `order:`), and one fleet repo with no phase notes.
- A scratch task note in a phase other than the focus phase, to move the session's Now item; delete it after the walk.

## Steps

1. With no Claude session running, open project-os-cockpit's overview.
2. Open your-sudoku's overview.
3. In project-os-cockpit's terminal, ask Claude to edit the scratch task, then look at the overview.
4. Click another active phase's row.
5. Open the overview of the repo with no phase notes.

## Expect

- Step 1: from the top, the Since you looked digest (if anything changed), the six count tiles at their present size, then the focus phase with its features, tasks, issues and requirements by ID and title under Doing, Needs you, Next and Done (folded). There is no one-line Now band.
- Step 1: below it, each other active phase is one row with a bar and counts; then the planned phases as a dim list; then a folded Completed band; then History.
- Step 2: PHASE-0010 is the first phase shown, above PHASE-0009.
- Step 3: within a few seconds the scratch task's phase becomes the first phase shown, with the scratch task under Doing or Next.
- Step 4: the row opens in place and shows that phase's items in the same groups.
- Step 5: the Now board is shown, as before.

## Not this check

- Needs you grouped by phase, and a planned phase's decisions resting: [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]].
- The trail in the strip above the terminal: [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]].
- The per-phase page `~overview/<PHASE>`, which is unchanged.

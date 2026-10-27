---
type: "[[test]]"
id: TST-0104
aliases: ["TST-0104"]
title: "The overview lists active phases on the left and shows the workers and unpushed commits in the centre"
status: active
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
scope: feature
level: acceptance
entrypoint: "The project overview, left pane and centre"
command: ""
last_verified: ""
covers: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
issues: []
tasks: ["[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]", "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]", "[[TASK-0712-The-Sidecar-Groups-The-Commits-Since-The-Last-Push-By-Feature]]", "[[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
area: ""
after: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
tags: [test, acceptance, overview, phases, workers]
---

# The overview lists active phases on the left and shows the workers and unpushed commits in the centre

## Purpose

Confirms what FEAT-0168 promises, against DES-0017's plate 1.

## Setup

- The cockpit app restarted on a build with TASK-0709 to TASK-0713.
- This repository open with commits not pushed, and a Claude session working with one agent.
- your-sudoku and one repository without phase notes available in the rail.

## Steps

1. Open the overview and compare it with DES-0017's plate 1.
2. Click a phase in the left pane that no worker is on, then click it again.
3. Open the overview of a repository whose only remote deploys, or read the refusal on a scratch copy.
4. Open your-sudoku's overview, then the overview of a repository without phases.

## Expect

- Step 1: the left pane lists each active phase in two lines: the ID, the title and worker dots, then a bar and the percentage.
- Step 1: a nearly done phase says so; Planned and Completed are folded lines with counts.
- Step 1: the centre's first section, Now, in detail, has a card per worker with its note and its feature's tasks as a checklist.
- Step 1: the second section, Where the workers are, has square rows with each worker's ring.
- Step 1: the third section, Since the last push, has the count, a Push button, one row per feature and a no-feature row.
- Step 1: no lifetime counters, no focus card and no long commit lines.
- Step 1: Since you looked stays above the centre while the mark is behind, until FEAT-0168 open question 1 is answered.
- Step 2: that phase's square row is added to Where the workers are, and its line on the left is shaded.
- Step 2: the page stays on the overview; the second click takes the row away; the row's phase ID opens the phase's page.
- Step 3: the button reads "deploy remote" and cannot be clicked, and the section says the remote is a deployment target.
- Step 4: your-sudoku's phase being worked on is listed with its workers.
- Step 4: the repository without phases shows the three centre sections without phase rows, and nothing mentions clicking a phase.

## Not this check

- What waits on you under each phase: [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]].

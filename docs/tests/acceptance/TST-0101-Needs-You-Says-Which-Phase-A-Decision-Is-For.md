---
type: "[[test]]"
id: TST-0101
aliases: ["TST-0101"]
title: "Needs you groups decisions by phase: a planned phase's decisions wait folded under it and leave the badges, another active phase's count on its row, and the whole project's stay in view"
status: draft
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"]
scope: feature
level: acceptance
entrypoint: "The left pane's Needs you list, the top-bar badge and the project overview"
command: ""
last_verified: ""
covers: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
issues: []
tasks: ["[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]", "[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
area: ""
after: ["[[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
tags: [test, acceptance, needs-you, phases]
---

# Needs you says which phase a decision is for

## Purpose

Confirms what FEAT-0165 and ADR-0044 promise: decisions are grouped by phase, a planned phase's decisions wait folded and leave the badges, active phases' decisions count, and a Whole project group is always shown.

## Setup

- The cockpit app restarted on a build with TASK-0697 and TASK-0698.
- your-trainer open: on 2026-10-25 it held decisions in planned phases, active phases and none.
- Note the top-bar Needs you badge before the build, for comparison.

## Steps

1. Open the left pane's Needs you list.
2. Open the overview.
3. In a scratch copy or with a revert ready, set one planned phase that holds a decision to `active`, save, and wait for the refresh. Set it back afterwards.

## Expect

- Step 1: a Whole project group first, holding ADRs without a phase, triage issues and pushes; then one group per active phase; then each planned phase's decisions folded as "waiting for a later phase · N".
- Step 1: the badge counts the Whole project and active-phase decisions only, and is lower than before the build by the number of resting decisions.
- Step 2: the Now phase's Needs you group lists its decisions; other active phases' rows show their counts; planned phases show "waiting for a later phase · N" folded.
- Step 3: the phase's decisions move out of the fold into their own group, and the badge rises by their number. After reverting, they fold again.

## Not this check

- The overview's layout itself: [[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On|TST-0100]].
- Which decisions are owed at all (ADR-0028's rule), which this feature does not change.

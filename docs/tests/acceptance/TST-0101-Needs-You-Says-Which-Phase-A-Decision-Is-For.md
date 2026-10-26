---
type: "[[test]]"
id: TST-0101
aliases: ["TST-0101"]
title: "What waits on you sits under its phase, and a planned phase's items leave the badges"
status: draft
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"]
scope: feature
level: acceptance
entrypoint: "The left pane on the overview and on the features page, and the top-bar page badges"
command: ""
last_verified: ""
covers: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
issues: []
tasks: ["[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]", "[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]", "[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
area: ""
after: []
tags: [test, acceptance, needs-you, phases]
---
# What waits on you sits under its phase, and a planned phase's items leave the badges

## Purpose

Confirms what FEAT-0165 and ADR-0044 promise, drawn as DES-0017 places it: each waiting item sits under its phase in the left pane, a planned phase's items are named in grey and leave the badges, and the items with no phase sit under a No phase line. Rewritten 2026-10-26 when FEAT-0165 joined DES-0017's build; it has never been run.

## Setup

- The cockpit app restarted on a build with TASK-0697, TASK-0709 and TASK-0698.
- This repository open. On 2026-10-26 DES-0017 counted 7 waiting items on the badges here: Intent 2, Issues 3, Tests 2, with REQ-0032 and REQ-0034 waiting under the planned PHASE-029.

## Steps

1. Open the overview and read the left pane from the top.
2. Read the page badges in the top bar.
3. Open the features page, open FEAT-0164, and open the left pane's Planned line.
4. In a scratch copy or with a revert ready, set PHASE-029 to `active`, save, and wait for the refresh. Set it back afterwards.

## Expect

- Step 1: each active phase has its waiting items under it, one row each.
- Step 1: a row is a red verb (Approve, Triage, Decide, Accept or Run), the ID in its type's colour, and the title.
- Step 1: a "No phase" line follows the active phases.
- Step 1: the folded Planned line says in grey how many wait there, "not counted".
- Step 1: the heading's total equals the badges' total, and the word "walk" appears nowhere in the list.
- Step 2: the badges add up to the heading's total.
- Step 2: no badge counts commits not pushed, if Edwin chose (a) on FEAT-0165 open question 1.
- Step 2: Features has no badge while its only waiting items belong to PHASE-029.
- Step 3: REQ-0032 and REQ-0034 sit in grey under PHASE-029, inside the open Planned line.
- Step 4: PHASE-029's items move under its active row, and the Features badge rises by their number.
- Step 4, after reverting: they return to the Planned line.

## Not this check

- The phase rows themselves, their bars and the centre of the overview: [[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|TST-0104]].
- Which decisions are owed at all (ADR-0028's rule), which this feature does not change.

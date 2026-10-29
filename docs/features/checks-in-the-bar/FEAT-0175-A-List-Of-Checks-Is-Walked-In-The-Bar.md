---
type: "[[feature]]"
id: FEAT-0175
aliases: ["FEAT-0175"]
title: "A list of checks is walked in the bar one step at a time, with the step highlighted in the test note, writing the same ledger record as the walk page"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 6, rule 3"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "An acceptance check or a short list of checks is walked in the bar one step at a time. The test note above highlights the current step; number keys record pass, partial, fail, blocked or not applicable; a failure asks for one line, which becomes an issue at triage. The run writes the same verdict events to the release ledger as the walk page."
requirements: []
tasks:
  - "[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]"
  - "[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]"
  - "[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[REQ-0028-Evidence-Names-Its-Witness]]"
  - "[[ADR-0037-A-Verdict-Is-An-Event]]"
  - "[[FEAT-0155-The-Release-Test-Goes-Section-By-Section]]"
---

# A list of checks is walked in the bar

## Goal

Edwin walks an acceptance check from the bar, one step at a time, with the step highlighted in the test note above. A step's result is a value he picks, not a sixth answer (DES-0018, rule 3). The result is written where every other walk writes it.

## Scope

- One step per card. The test note's step is highlighted above.
- Number keys pick pass, partial, fail, blocked or not applicable.
- A failure asks for one line, drafted as an issue at `triage` linked to the check.
- The last card shows what the run will write before anything is written.
- The run writes verdict events to the release ledger exactly as the walk page does (ADR-0037), naming its witness (REQ-0028).

Out of scope: retiring the walk page, the acceptance runner or the release test sheet (D7: no view changes for now). The release lifecycle's page.

## Acceptance

- Starting a walk of a test from the bar highlights its first step in the test note above.
- Each number key records that step's result and moves to the next.
- A fail asks for one line; sending it creates an issue at `triage` that links the test and the step.
- The last card lists every result and what will be written; nothing is written before Send.
- After Send, the ledger holds the same events the walk page would have written for the same results, with Edwin named as the witness.

## Findings

- Marking a check happens in four places today and running a test in three, each writing a different record (DES-0018, round 2's third tab). This feature writes the walk page's record, so the bar does not add a fifth.
- FEAT-0151 built the step-by-step walk and its ledger writes; FEAT-0155 (which superseded it) opens the release test one section at a time.

## Open questions

- Which writer does the bar call: the walk page's route, or the single-check verdict route? They must not diverge.
- Does a walk started from the bar need a release to be open, as the walk page does?

## Tasks

TASK-0773 to TASK-0775; the order is in `plan/PLAN.md`. TASK-0773 answers both questions above.

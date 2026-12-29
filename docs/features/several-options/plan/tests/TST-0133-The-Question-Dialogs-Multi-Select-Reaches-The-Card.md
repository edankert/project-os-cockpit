---
type: "[[test]]"
id: TST-0133
aliases: ["TST-0133"]
title: "The question dialog's multi-select reaches the card as a question that takes several options"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
scope: feature
level: unit
entrypoint: "cd desktop && command claude plugin test plugin/claude-code"
command: "cd desktop && command claude plugin test plugin/claude-code"
last_verified: ""
covers: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
issues: []
tasks: ["[[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks]]", "[[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold]]", "[[TASK-0860-The-Register-The-Change-Note-And-A-Look-At-The-Real-Bar]]", "[[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The question dialog's multi-select reaches the card

## Purpose

This test proves that a dialog question that allows several options is filed as one that takes several. It also proves that the texts the agent reads name the new flags.

## Procedure

- Run the `command:` above from the repository root.

## Expected results

- Every case passes. The cases for this feature are listed in [[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks|TASK-0858]] and [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]], "Definition of Done". One more case, for [[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label|TASK-0861]]: a multi-select question sends the dialog's own labels as `labels`.

## Adequacy (who verifies this test?)

- The implementer breaks each rule once, on purpose, and notes here that a test failed.
- Implementer, 2026-12-29: removing `several` from a part or a one-question card, the old words, the new refusal sentence or the new reminder sentence each made a case fail.
- Implementer, 2026-12-29 (TASK-0861): without `labels` in the plugin, 3 cases failed.

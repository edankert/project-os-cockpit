---
type: "[[test]]"
id: TST-0132
aliases: ["TST-0132"]
title: "The bar ticks several options by mouse and by keyboard, and keeps them through a repaint"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
scope: feature
level: unit
entrypoint: "cd desktop && npm run build && node --test tests/answer-bar.test.mjs tests/answer-bar-wiring.test.mjs tests/sitting.test.mjs"
command: "cd desktop && npm run build && node --test tests/answer-bar.test.mjs tests/answer-bar-wiring.test.mjs tests/sitting.test.mjs"
last_verified: ""
covers: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
issues: []
tasks: ["[[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options]]", "[[TASK-0860-The-Register-The-Change-Note-And-A-Look-At-The-Real-Bar]]", "[[TASK-0862-Command-Enter-Accepts-Wherever-The-Bar-Has-The-Keyboard]]", "[[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The bar ticks several options

## Purpose

This test proves that the bar ticks, unticks and sends several options, by mouse and by keyboard. It also proves that a repaint loses nothing, and that a question with one option is unchanged.

## Procedure

- Run the `command:` above from the repository root.

## Expected results

- Every case passes. The cases for this feature are listed in [[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options|TASK-0857]], "Definition of Done". The later cases are listed below and in [[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label|TASK-0861]].

- ⌘⏎ and Ctrl+⏎ (TASK-0862), in `answer-bar-wiring.test.mjs`: they accept once from the bar or an option, do nothing while Accept is off or a key is held, leave a lapsed card, another kind of card, a permission prompt and a quiet bar alone, and let other ⌘ keys pass.

- TASK-0861, in `answer-bar.test.mjs`: the option rows, the list of questions, the owed line and the sentence after sending name a ticked option as the record does.

## Adequacy (who verifies this test?)

- The implementer breaks each rule once, on purpose, and notes here that a test failed.
- Implementer, 2026-12-29: each rule in the bar was removed once and a case failed; TASK-0857 names the one removal that changes no behaviour.
- Implementer, 2026-12-29 (TASK-0861): without the new naming in the bar, 3 cases failed.

---
type: "[[test]]"
id: TST-0131
aliases: ["TST-0131"]
title: "The card store and cockpit ask take several options and name every one in the record"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
scope: feature
level: integration
entrypoint: ".venv/bin/python -m pytest -q tests/test_cards.py tests/test_card_delivery.py tests/test_cli_ask.py"
command: ".venv/bin/python -m pytest -q tests/test_cards.py tests/test_card_delivery.py tests/test_cli_ask.py"
last_verified: ""
covers: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
issues: []
tasks: ["[[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One]]", "[[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold]]", "[[TASK-0860-The-Register-The-Change-Note-And-A-Look-At-The-Real-Bar]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The card store and cockpit ask take several options

## Purpose

This test proves that a stored card, its answer, the line in the note and the message to the session hold exactly the ticked options. It also proves that older cards still work, and that the words given with `--wanted` are stored and shown nowhere.

## Procedure

- Run the `command:` above from the repository root.

## Expected results

- Every case passes. The cases for this feature are listed in [[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One|TASK-0856]], [[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks|TASK-0858]] and [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]], "Definition of Done". They do not exist until those tasks are built; the files do.

## Adequacy (who verifies this test?)

- The implementer breaks each rule once, on purpose, and notes here that a test failed.
- Implementer, 2026-12-29: each rule in `cards.py` and `cli.py` was removed once and a case failed; TASK-0856 and TASK-0859 list them.

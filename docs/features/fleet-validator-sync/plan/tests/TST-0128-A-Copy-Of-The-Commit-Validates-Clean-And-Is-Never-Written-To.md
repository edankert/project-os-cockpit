---
type: "[[test]]"
id: TST-0128
aliases: ["TST-0128"]
title: "A copy of the commit validates clean, and validating never writes to it"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TASK-0849-The-Fleet-Validator-Tests-Check-A-Copy-Of-The-Whole-Commit]]"]
phase: "[[PHASE-041-The-Gate-Runs-Where-The-Checks-Are]]"
scope: feature
level: integration
entrypoint: ".venv/bin/pytest tests/test_fleet_validate.py -q"
command: ".venv/bin/pytest tests/test_fleet_validate.py -q"
last_verified: ""
covers: ["[[FEAT-0143-The-Fleet-Runs-One-Validator]]"]
issues: []
tasks: ["[[TASK-0849-The-Fleet-Validator-Tests-Check-A-Copy-Of-The-Whole-Commit]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# A copy of the commit validates clean, and validating never writes to it

## Purpose

This test proves that the cockpit's fleet check reads a repo without changing it, counts its errors correctly, and reports a repo it cannot check as unavailable.

## Procedure

- Run `.venv/bin/pytest tests/test_fleet_validate.py -q` from the repo root.

## Expected results

- Every case passes. On 2026-12-29 all 17 passed, in 35 seconds.

## Adequacy (who verifies this test?)

- Three of the cases failed after commit 18b6c9c, when the copy they check left out the files at the repo root. They pass with the whole commit copied (TASK-0849). No test note ran this file before, so the pre-push run did not include it.

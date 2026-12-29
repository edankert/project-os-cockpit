---
type: "[[test]]"
id: TST-0126
aliases: ["TST-0126"]
title: "The sidecar serves only an estimate it can trust"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]"]
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
scope: feature
level: unit
entrypoint: ".venv/bin/pytest tests/test_estimates.py -q"
command: ".venv/bin/pytest tests/test_estimates.py -q"
last_verified: ""
covers: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
issues: []
tasks: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]", "[[TASK-0855-Both-Cards-Draw-The-Estimate-As-A-Time-Bar-With-A-Soft-End]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# The sidecar serves only an estimate it can trust

## Purpose

This test proves that the live session carries its estimate, that a missing, damaged or foreign file reads as none, that a bad start time reads as none and keeps the rest, that no session id reaches a file outside the folder, and that a changed file is announced.

## Procedure

- Run `.venv/bin/pytest tests/test_estimates.py -q` from the repo root.

## Expected results

- Every case passes.

## Adequacy (who verifies this test?)

- The implementer removed the file checks and the serving code one at a time in a copy on 2026-12-29. The first pass found weak tests for a pipe in place of the file and for an oversize file, and a test was added for each.
- TASK-0855 added the job's start time: it is served when it is not later than the earliest time, and a missing, damaged or later one reads as none without hiding the other fields. Removing the "not later than the earliest" rule on 2026-12-29 failed one case.

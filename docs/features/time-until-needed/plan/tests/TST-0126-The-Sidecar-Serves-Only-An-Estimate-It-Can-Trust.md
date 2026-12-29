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
tasks: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]"]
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

This test proves that the live session carries its estimate, that a missing, damaged or foreign file reads as none, that no session id reaches a file outside the folder, and that a changed file is announced.

## Procedure

- Run `.venv/bin/pytest tests/test_estimates.py -q` from the repo root.

## Expected results

- Every case passes.

## Adequacy (who verifies this test?)

- The implementer removed the file checks and the serving code one at a time in a copy on 2026-12-29. The first pass found weak tests for a pipe in place of the file and for an oversize file, and a test was added for each.

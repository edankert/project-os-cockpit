---
type: "[[test]]"
id: TST-0117
aliases: ["TST-0117"]
title: "The sidecar splits a session's cost by model and between the main session and its sub-agents"
status: active
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: unit
entrypoint: ".venv/bin/python -m pytest tests/test_session_cost_split.py"
path: "tests/test_session_cost_split.py"
command: ".venv/bin/pytest tests/test_session_cost_split.py -q"
covers: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
issues: []
tasks: ["[[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The sidecar splits a session's cost by model and by sub-agent

## Purpose

This test proves the figures behind the worker card's split line. It builds fixture transcripts with known token counts, a main session on one model and sub-agents on two others, and checks the cost per model and the main and sub-agent shares.

## Procedure

- Fixture: a main transcript on Fable and two files under `subagents/`, one on Opus and one on Sonnet, each with known input, cache-write, cache-read and output tokens.
- Cases: the per-model cost equals the price table applied to those tokens; the main session's share equals the cost the card already shows; a session with no sub-agent reports main alone and a sub-agent count of 0, and a session with no turn and no sub-agent reports no split; the shares add up to 100% of the total; a sub-agent on the same model as the main session counts as a sub-agent.

## Expected results

- Every case passes.

## Adequacy (who verifies this test?)

- Checked 2026-11-20 by breaking the code three ways, one at a time; each made a case fail. Sub-agent costs left out of the sum: 4 failed. Fable 5.2's cache-read rate set to the old 0.1: 2 failed. An unchanged file opened again on every poll: 1 failed. Restored: 9 passed. A tenth case was added the same day after the review: a transcript that ends in an unfinished line is not opened again until it changes, and the case fails when `spend()` forgets the size it saw.
- Written with the code in [[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents|TASK-0831]]. Before close-out, break the split (for example, count sub-agent turns as the main session's) and confirm a case fails.

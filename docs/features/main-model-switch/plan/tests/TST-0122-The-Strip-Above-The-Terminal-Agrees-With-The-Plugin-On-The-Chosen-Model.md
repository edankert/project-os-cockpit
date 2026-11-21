---
type: "[[test]]"
id: TST-0122
aliases: ["TST-0122"]
title: "The strip above the terminal shows no wrong-model warning for the model the cockpit setting chose"
status: draft
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: unit
entrypoint: ".venv/bin/pytest tests/test_model_pin.py -q"
path: "tests/test_model_pin.py"
command: ".venv/bin/pytest tests/test_model_pin.py -q"
covers: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
issues: []
tasks: ["[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The strip above the terminal agrees with the plugin on the chosen model

## Purpose

This test proves that the sidecar's copy of the wrong-model warning, which the strip above the terminal shows, follows the plugin's new rule. A session on the model the cockpit setting chose shows no warning; the rest of the rules stay equal to the plugin's.

## Procedure

- A session on Opus in a repository pinned to `fable`, with Opus chosen for the terminal: no warning.
- The same session with nothing chosen: the warning names Opus and the pin, as today.
- Opus chosen but the session runs Sonnet: the warning shows.
- The plugin's own cases for `modelKey` and `honoursPin`, which `tests/test_model_pin.py` already runs against `model_pin.py`, still pass.

## Expected results

- Every case passes and the command exits 0.

## Adequacy (who verifies this test?)

- To be filled by the implementer: remove the new rule from `model_pin.py` and record which case failed.

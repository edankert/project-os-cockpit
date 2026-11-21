---
type: "[[test]]"
id: TST-0122
aliases: ["TST-0122"]
title: "The strip above the terminal shows no wrong-model warning for the model the cockpit setting chose"
status: active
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

- Removing the new rule from `model_pin.warning` (`if chosen and honours_pin(model, chosen): return None`) failed two tests: `test_a_session_on_the_chosen_model_has_no_warning` and `test_the_state_route_follows_the_file_the_app_names`. With the rule restored all 11 tests in `tests/test_model_pin.py` pass (2026-11-21, TASK-0837).
- The file is read by `model_pin.chosen_model`, which `test_the_chosen_model_is_read_from_the_file_and_only_fable_or_opus_counts` checks for no path, no file, an empty file, an unknown value, bytes that are not text, and a folder.
- The plugin's own cases (`test_the_comparison_is_project_os_plugins_case_for_case`) were not changed. They read the plugin's test file under `tools/`, which does not yet carry the plugin's new rule; the main session re-ran them on 2026-11-21 after the sync to template commit 9589806, and all 11 tests passed.
- The path reaching a real sidecar started by the app is checked in `desktop/tests/shell-secret.test.mjs` ("a spawned sidecar is told where the chosen model is written, and the strip follows that file (FEAT-0187)"); see TST-0121's Adequacy.

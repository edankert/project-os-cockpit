---
type: "[[change]]"
id: CHG-20261217-A-Test-A-Command-Runs-Shows-Only-The-Steps-A-Person-Runs
title: "A test that a command runs shows, counts and walks only the steps a person runs"
status: merged
owner: user:edwin
created: 2026-12-17
updated: 2026-12-17
source: ["[[ISS-0332]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/cockpit.py", "src/project_os_cockpit/server.py", "src/project_os_cockpit/card_checks.py", "tests/test_hand_test_steps.py"]
platforms: []
issues: ["[[ISS-0332]]"]
features: ["[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0845]]"]
---

# A test that a command runs shows only the steps a person runs

## Summary

A test note with a `command:` no longer shows all its steps to a person. The feature tests panel, the Run button and the checks card now count only the steps in its `hand_steps:`, and none when it has no `hand_steps:`. In supernote-tone-fill, TST-0002 now shows 18 steps instead of 53, TST-0003 shows none instead of 13, and TST-0004 and TST-0005 show 1 each instead of 13 and 16.

## What changed

- **One list of the steps a person runs.** `hand_test_steps` in `cockpit.py` decides it as the release test does with no platform named (`Check.hand_parts`), using that module's own `read_hand_steps`. A note with no `command:` keeps every step. So does a note whose `hand_steps:` is broken, and a note with only `commands:`, because that field covers one named platform and the panel names none.
- **A kept step keeps its number under `## Steps`.** The bar's checks card and the runner show step 19 as 19, and a result recorded from them reads like the release test's `TST-0002.19`.
- **Six places use it:** the panel's count, its list of tests to run, a test row's count and proven count, the review route that feeds the step runner, and the checks card. A checks card for a test with nothing left for a person is refused, and the message says why.

## What you may notice

- A fully automated test no longer has a Run button; the panel says there are no steps for a person.
- A bullet nested under a numbered step is not counted as a step of its own on a test with a command.

## Impact

- [[SUR-0001-The-Tests-View]]: a test that a command runs lists only the steps a person still runs, and a fully automated test lists none.

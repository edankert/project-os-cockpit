---
type: "[[issue]]"
id: ISS-0332
aliases: ["ISS-0332"]
title: "The tests panel and the step runner count every step of a test that a command already runs, so TST-0003 shows 13 steps when nobody has any to run"
status: fixed
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-17
updated: 2026-12-17
source: ["Edwin, in a supernote-tone-fill session, 2026-12-17: 'yes, fix the hand_steps count in the cockpit'"]
reported_by: user:edwin
question: ""
severity: medium
component: cockpit-server
parent: ""
related: ["[[TASK-0845]]", "[[FEAT-0175]]", "[[FEAT-0128]]", "[[ISS-0326]]"]
tests: []
---

# A test that a command already runs still shows all its steps for a person

## Problem

**The feature tests panel and the step runner tell Edwin to walk steps that a command already runs.** In supernote-tone-fill, TST-0002 has `command: npm test` and `hand_steps: [1, 3, 10, ...]`, 18 steps for a person out of 53, and the panel says 53. TST-0003 is fully automated (a command, no `hand_steps`) and shows 13 steps. TST-0004 keeps one step by hand and shows 13. TST-0005 keeps one and shows 16.

The release test already decides this correctly: `Check.hand_parts` keeps only the `hand_steps` positions where a command covers the check. The cockpit's own step reader, `manual_test_steps`, never looks at `command:` or `hand_steps:`, and four places count its result.

> [!quote] As reported — 2026-12-17 (user:edwin)
> yes, fix the hand_steps count in the cockpit

## Repro

Point the cockpit at supernote-tone-fill and open the feature tests panel for the feature that TST-0003 verifies. The row says 13 steps. Opening the note and choosing Run lists all 13.

## Expected

A test with a `command:` and `hand_steps: [..]` counts and runs only those steps. A test with a `command:` and no `hand_steps` has no step for a person, so no Run button. A test with no `command:`, or with a `hand_steps` the release test calls broken, keeps every step.

## Actual

Every list item under `## Steps` is counted and run, whatever the note says a command covers.

## Evidence

- `src/project_os_cockpit/cockpit.py`: `scope_tests_payload` ("steps"), the runs list at about line 2239, `_test_as_surface`, `manual_test_step_state`.
- `src/project_os_cockpit/server.py`: the review route sends `payload["steps"]` to the runner.
- `src/project_os_cockpit/card_checks.py`: `_steps` builds the checks card from every step.
- Rule: `tools/instructions/TESTING.md`, "The release test", rules 1 and 2; `release_test_bundled.py` `Check.hand_parts`.

No sibling found (searched: hand_steps, steps count, manual_test_steps in docs/issues).

## Next Actions

- [x] [[TASK-0845]] adds one helper that returns the steps a person runs and uses it in every place above.

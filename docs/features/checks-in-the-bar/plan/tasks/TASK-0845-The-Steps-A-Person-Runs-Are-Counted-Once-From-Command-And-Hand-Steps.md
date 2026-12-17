---
type: "[[task]]"
id: TASK-0845
aliases: ["TASK-0845"]
title: "The steps a person runs are decided once, from command and hand_steps, and the panel, the runner and the checks card all use that list"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-17
updated: 2026-12-17
source:
  - "Edwin 2026-12-17: 'yes, fix the hand_steps count in the cockpit'"
parent: "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[ISS-0332]]"]
tests: []
---

# The steps a person runs are decided once

[[ISS-0332]] has the occurrence: a test whose command covers most or all of its steps still shows and runs every step.

## Definition of Done

- [x] One helper in `cockpit.py`, `hand_test_steps(record)`, returns the steps a person runs for a test note. It reuses `read_commands` and `read_hand_steps` from `release_test_bundled.py`, so it decides as `Check.hand_parts` does with no platform named.
- [x] A test with `command:` keeps only its `hand_steps` positions, each with its own number from `## Steps`, and none when it lists none. A test with no `command:`, a broken `hand_steps`, or only `commands:` keeps every step.
- [x] The feature tests panel, the run list, the test row's count and its proven count, the review route's `steps` and the checks card all use the helper.
- [x] Pytest cases cover command with hand_steps, command without, no command, broken hand_steps and nested lines under steps, and fail when the helper is bypassed.
- [x] A change note records it.

## Steps

- [x] `hand_test_steps` and a line-keeping variant of `manual_test_steps`.
- [x] Use it at the six call sites.
- [x] Tests; the whole suite.
- [x] Change note, statuses, validator.

## Decisions

- `commands:` alone (no `command:`) keeps every step. With no platform named the release test counts only `command:`, and the panel names no platform either.
- A kept step keeps the number it has under `## Steps`, so a result recorded from the bar or the runner reads the same as the release test's part `TST-0002.19`.
- A bullet nested under a kept step is not a step of its own, so it is not counted.

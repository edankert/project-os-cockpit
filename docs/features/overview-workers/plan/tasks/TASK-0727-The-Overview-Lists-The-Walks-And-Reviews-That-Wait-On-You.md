---
type: "[[task]]"
id: TASK-0727
aliases: ["TASK-0727"]
title: "The overview lists the acceptance walks and independent reviews that wait on the person, one row per feature in an active phase, counted on no badge"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'the solution is apparently waiting for me to do the tests, it would be good to make these somehow visible on the overview page'; then 'can we have these on the overview page instead or as well?'"
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The overview lists the walks and reviews that wait on you

PHASE-045's five features are built and wait on Edwin: a walk of each acceptance test (TST-0101 to TST-0105) and an independent review of each feature. Nothing on the overview says so.

## Definition of Done

- [x] The overview's centre has a section listing, for each feature in an active phase whose work is built, what still waits on the person: the walk of each of its acceptance tests not yet `passing`, and its independent review while none is recorded. *Evidence:* `verification_owed.py` builds it, served at `/api/cockpit/verification-owed`; on this repository 13 owed across 9 features in PHASE-037, PHASE-045 and PHASE-046. It leads the centre (my placement: what waits on you first), drawn only when something is owed.
- [x] One row per feature: the feature's ID in its type's colour and its title, then what waits ("walk TST-0105", "review"). A click on a walk opens the test note, where the walk is done; a click on the feature opens it. *Evidence:* `buildVerificationOwedRow`; the visible verb is "test TST-0105", not "walk", because ADR-0050 retired that word from the cockpit's code (`test_release_test_names.py`).
- [x] With nothing waiting, the section is not drawn. *Evidence:* `fillVerificationOwed` hides and empties it on an empty or failed read.
- [x] It adds nothing to any badge ([[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests|REQ-0037]]). *Evidence:* the route test checks `/api/cockpit/obligations` lists none of the owed tests.
- [x] Renderer tests and, if the data needs it, sidecar tests; the capability register says where the owed walks and reviews are reached. *Evidence:* `tests/test_verification_owed.py`, 3 tests; `desktop/tests/verification-owed.test.mjs`, 4 tests; three centre-order tests updated; 13 mutations each failed a test. Desktop 333 passed, pytest 2406 passed. Register: two new rows; [[CHG-20261027-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You]].

## Notes

- Shown in the centre only, not also in the left pane: one place for one thing.


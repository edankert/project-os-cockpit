---
type: "[[change]]"
id: CHG-20261027-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You
title: "The overview opens with the acceptance tests and reviews that wait on you, one row per built feature in an active phase, counted on no badge"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0727-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You]]"]
commit: "3bd6449"
pr: ""
impacts: ["src/project_os_cockpit/verification_owed.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Tests-Page-Shows-The-Acceptance-Debt]]"]
---

# The overview lists the tests and reviews that wait on you

## Summary

The overview now opens with **Waiting on you to verify**. It lists each built feature in an active phase that still waits on you, grouped under its phase. Built means every one of its tasks is done. Each row has the feature's ID and title, then what waits:

- a "test TST-0105" button for each of its acceptance tests not yet `passing`; a click opens the test, where you run it;
- "review" while its independent review is not recorded.

On this repository it reads 13, across 9 features in three phases. Besides PHASE-045's five, it shows that FEAT-0157 and FEAT-0159 still wait on a test, and FEAT-0161 to FEAT-0163 on a review. FEAT-0168 joins the list now that its last task is done.

With nothing owed, the section is not drawn. It counts on no badge: [[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests|REQ-0037]] keeps acceptance tests off the obligation badge, and only the overview reads this list. It is bounded to features in active phases, so it stays a handful of rows.

## Choices made

- **It leads the centre.** Edwin asked for the owed tests on the overview, "instead or as well" as the left pane. It is in the centre only, one place for one thing, and first, because it is the one thing there that waits on the person.
- **The button says "test", not "walk".** ADR-0050 retired "walk" from the cockpit's code, and a guard test enforces it.
- **A review is owed while `review_verdict` is empty.** A feature whose verdict asks for changes is not listed again; answering a verdict is CLAUDE.md's `review_response:` rule.

## Impact

- **Sidecar**: the new `verification_owed.py` and the route `GET /api/cockpit/verification-owed`.
- **Renderer**: `buildVerificationOwed`, `fillVerificationOwed` and their row builders; the overview's centre now has four sections.
- **Capability register**: `shell.overview.verification-owed` and `api.read.verification-owed`, with a log line.

## Verification

- **Tests:** desktop 333 passed; pytest 2406 passed, 17 skipped.
  - `tests/test_verification_owed.py`, 3 tests: only built features in active phases, only acceptance tests not passing, the review owed only without a verdict, nothing owed left out; the route serves it and the badge lists none of it.
  - `desktop/tests/verification-owed.test.mjs`, 4 tests: rows under their phases in the types' colours, each click's target, nothing drawn when nothing is owed or the read fails, and the section leading the centre.
  - Three earlier tests that pinned the centre's three sections now pin four.
- **Mutations:** 13 mutations each failed a test, across the payload's rules and the section's drawing.
- **Looked at:** the live harness against this repository's sidecar drew the 13 under PHASE-037, PHASE-045 and PHASE-046, above Now, in detail.

---
type: "[[change]]"
id: CHG-20261111-Issues-That-Wait-On-Your-Check-Show-On-The-Overview-And-The-Worker-Cards
title: "Each open issue that waits on your check by hand is listed on the overview, with the check in its own words"
status: merged
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source: ["[[TASK-0808-The-Overview-Lists-Each-Open-Issue-That-Waits-On-Your-Check]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/owner_check.py", "src/project_os_cockpit/verification_owed.py", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You]]"]
---

# Issues that wait on your check show on the overview

## Summary

The overview's "Waiting on you to verify" now lists each open issue whose fix waits for you to try it by hand. Each row has the issue's ID and title, and under them the check in the issue's own words, such as *"On an iPad, connect a trainer, force-quit the app, relaunch it and pick the rider: the trainer is still set up and reconnects with one tap."* A click on any part opens the issue. The issues come after the features, under the line "Issues".

An issue waits on your check when its frontmatter has a non-empty `check:` field and its status is not terminal. The field sits beside `question:` and holds one or two sentences: what to do, on what device, and what you should see. On 2026-11-11 your-trainer had 19 such issues and this repository none.

## Choices made

- **The check is the issue's own field, not an acceptance test.** your-trainer caps the checks its owner runs by hand at ten per release and platform (its ADR-0020), and every acceptance test joins its release ledger. A one-off check an issue owes would crowd that suite, so it lives on the issue.
- **Terminal is the cockpit's `COMPLETED_STATUSES`.** Fixed, closed, declined and the rest of the done and archived bands leave the list. A `deferred` issue is not terminal there, so one that keeps its `check:` is still listed.
- **Issues are not limited to active phases.** An issue's subject is the issue itself ([[ADR-0028-Work-Has-Three-Phases|ADR-0028]]), and no decision here says its check waits for a phase. A feature's tests still wait for its phase to be active.
- **It counts on no badge**, as for the feature rows ([[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests|REQ-0037]]). The section's own count includes the issues.
- **One rule in one place.** `owner_check.py` decides which issues wait on your check, so the worker cards and the project cards can read the same answer.

## Impact

- **Sidecar**: the new `owner_check.py`; `GET /api/cockpit/verification-owed` gains `issues`, and its `total` counts them.
- **Renderer**: `fillVerificationOwed` draws the issues after the features with `buildVerificationOwedIssue`.
- **Capability register**: `shell.overview.verification-owed` and `api.read.verification-owed` gain dated lines.

## Verification

- `tests/test_verification_owed.py`, 5 tests, 2 new: an issue with a check is listed in any phase or none, its check trimmed; a terminal issue, an empty check and a missing one are not; a corpus of issues alone is listed and counted; the route serves them and the obligation badge does not count an open issue's check. All five fail with `verification_owed.py` reverted.
- `desktop/tests/verification-owed.test.mjs`, 6 tests, 2 new: the issues follow the features under "Issues", IDs in the issue colour, with title and check, each part opening the issue; a section with only issues is drawn. Each new test failed under its own mutation (drawing nothing without features; a check that opens nothing), and all six fail with `renderer.ts` reverted.

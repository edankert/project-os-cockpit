---
type: "[[task]]"
id: TASK-0808
aliases: ["TASK-0808"]
title: "The overview's Waiting on you to verify lists each open issue that waits on your check, with its ID, title and the check to do"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Edwin 2026-11-11: 'Any issue owing a check by me, should be identified as such in the overview and as part of the worker overview.'"
  - "The contract your-trainer adopts, 2026-11-11: an issue waits on the owner's check when its frontmatter has a non-empty `check:` field and its status is not terminal. `check:` sits beside `question:` and says in one or two sentences what to do, on what device, and what the owner should see."
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0727-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You]]", "[[TASK-0809-A-Worker-Card-Says-When-Its-Issue-Waits-On-Your-Check]]", "[[TASK-0810-A-Project-Card-Counts-The-Issues-That-Wait-On-Your-Check]]"]
tests: []
---

# The overview lists each open issue that waits on your check

The overview's "Waiting on you to verify" section lists built features only, so an issue whose fix waits for Edwin to try it on a device appears nowhere. After this task the section also lists each such issue: its ID, its title, and the check itself, in the words the issue gives.

An issue waits on your check when its frontmatter has a non-empty `check:` field and its status is not terminal. Terminal is the cockpit's `COMPLETED_STATUSES` (`statuses.py`): fixed, closed, done, declined and the rest of the done and archived bands. A `deferred` issue is not terminal there, so one with a `check:` is still listed.

## Definition of Done

- [x] `/api/cockpit/verification-owed` serves `issues`: each open issue with a non-empty `check:`, as `{id, title, rel, status, check}`, sorted by ID. `total` counts each issue once, beside the tests and reviews. *Evidence:* `owner_check.issues_waiting`, read by `verification_owed_payload`; on your-trainer 19 issues on 2026-11-11, on this repository none.
- [x] Issues are not limited to active phases. Triage waits for no phase ([[ADR-0028]]), and no ADR here says an issue's check waits for its phase. *Evidence:* `issues_waiting` reads every issue; the test's ISS-0901 has no phase and ISS-0902 a planned one, and both are listed.
- [x] The section draws the issues after the features, under the line "Issues". Each row has the issue's ID in the issue colour and its title, both opening the issue, and the check text under them. A section with issues and no features is drawn. *Evidence:* `fillVerificationOwed` and `buildVerificationOwedIssue`; `desktop/tests/verification-owed.test.mjs` "each issue that waits on your check follows the features" and "a section with only issues is drawn".
- [x] It adds nothing to any badge, as for the feature rows ([[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests|REQ-0037]]). *Evidence:* `test_the_route_serves_it_and_the_badge_does_not_count_it` checks `/api/cockpit/obligations` does not list the open issue with a check.
- [x] Sidecar and renderer tests that fail without the change; the capability register's two rows say what the section and the route now carry. *Evidence:* pytest `tests/test_verification_owed.py` 5 passed, all 5 fail with `verification_owed.py` reverted; desktop `verification-owed.test.mjs` 6 passed, all 6 fail with `renderer.ts` reverted, and each new renderer test failed under its own mutation. Register: both rows gain a dated line ([[CHG-20261111-Issues-That-Wait-On-Your-Check-Show-On-The-Overview-And-The-Worker-Cards]]).

## Notes

- The check is the issue's own field, not an acceptance test. your-trainer's ADR-0020 caps the checks its owner runs by hand at ten per release and platform, and every acceptance test joins the release ledger, so a one-off check an issue owes is kept out of that suite.
- The cockpit's own issue template is synced from project-os and has no `check:` line yet. Adding it is upstream's change, not this repo's.

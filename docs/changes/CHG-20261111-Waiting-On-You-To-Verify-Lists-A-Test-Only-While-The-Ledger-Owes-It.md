---
type: "[[change]]"
id: CHG-20261111-Waiting-On-You-To-Verify-Lists-A-Test-Only-While-The-Ledger-Owes-It
title: "Waiting on you to verify lists a built feature's test only while it has not been run, by the release ledger"
status: merged
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source: ["[[TASK-0811-A-Built-Features-Acceptance-Test-Is-Owed-By-The-Release-Ledger]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/verification_owed.py", "src/project_os_cockpit/next_worker.py"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You]]", "[[CHG-20261111-Issues-That-Wait-On-Your-Check-Show-On-The-Overview-And-The-Worker-Cards]]"]
---

# Waiting on you to verify lists a test only while the ledger owes it

## Summary

The overview's "Waiting on you to verify" no longer shows a "test TST-…" button for an acceptance test you have already run. Before this change the section read only the test's status. An acceptance test rests at `active` and its result lives in the release ledger, the JSON file per platform under `docs/releases/ledgers/` (`STATUSES.md`). So in a repository with a ledger, every acceptance test of a built feature was listed as owed for good.

The section now reads the rule the dashed next-worker card has read since TASK-0707. An acceptance test has been run when no platform's ledger still owes it. A repository with no ledger has recorded no run. Any other test a person runs has been run when it is `passing`. A test with a `command:` is run by a machine and is not listed.

## Choices made

- **One function for both surfaces.** `next_worker.unrun_checks` returns the tests as notes, and `verification_owed.py` reads it. The dashed card and the section can no longer disagree about whether a test is owed.
- **The list now includes any test a person runs, not only acceptance tests.** That is the next-worker card's rule, and who runs a test is decided by `command:` alone ([[ADR-0034-Three-Axes-Not-One-Word|ADR-0034]]). A test with no `command:` at another level is a person's, so it is listed until it is `passing`.

## Impact

- **Sidecar**: `next_worker.unrun_checks` is new and public; `_unrun_checks` returns its IDs. `verification_owed.py` drops its own status rule.
- **Capability register**: `shell.overview.verification-owed`, `api.read.verification-owed` and `api.read.next-worker` gain dated lines.

## Verification

- `tests/test_verification_owed.py` gains a test with a ledger: a test with a pass is not listed and one with a fail is. The corpus now records its walked tests in a ledger, as a real repository does, and its unit test has a `command:`. With only the old status rule put back, three tests fail, the new one among them.
- `tests/test_next_worker.py` passes unchanged, so the dashed card's rule did not move.

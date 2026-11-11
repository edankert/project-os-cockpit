---
type: "[[task]]"
id: TASK-0811
aliases: ["TASK-0811"]
title: "Waiting on you to verify lists a built feature's acceptance test only while the release ledger still owes it, as the next-worker card already does"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Found 2026-11-11 while building TASK-0808: `verification_owed.py` counts an acceptance test as owed while its status is not `passing`. In a repo with a release ledger, an acceptance test stays at `active` and its result lives in the ledger, so every such test is listed as owed forever."
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "XS"
due: ""
depends: []
blocks: []
related: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]"]
tests: []
---

# A built feature's acceptance test is owed by the release ledger

The overview's "Waiting on you to verify" shows a "test TST-…" button for a test Edwin has already run, when the repo keeps its results in a release ledger. The ledger is the JSON file per platform under `docs/releases/ledgers/` that holds each check's result. An acceptance test there stays at `active`, and the section reads only the status. The next-worker card has the right rule since TASK-0707 (`next_worker._unrun_checks`): an acceptance test is owed while some platform's ledger still owes it, and in a repo with no ledger it is owed, because no run is recorded. Any other test a person runs is owed while it is not `passing`.

After this task the section uses that same rule, so a test is listed only while it has not been run. It also follows that rule in leaving out a test with a `command:`, which a machine runs.

This is a defect in code TASK-0808 changes, found while changing it, so it is fixed here under its own task and commit (`QUALITY.md`, ADR-0047).

## Definition of Done

- [x] A built feature's test is listed only while `next_worker`'s rule says it has not been run; the two share one function. *Evidence:* `next_worker.unrun_checks` returns the notes and `_unrun_checks` their IDs; `verification_owed.py` builds each feature's `tests` from `unrun_checks` and its own status rule is gone. `tests/test_next_worker.py` passes unchanged.
- [x] A test that fails without the change: a ledgered test with a pass on every platform is not listed, and one a platform still owes is. *Evidence:* `test_a_ledgered_acceptance_test_is_owed_until_the_ledger_has_its_pass` in `tests/test_verification_owed.py` (TST-0901 passed on macos is not listed; TST-0902 failed there is). The corpus records its walked tests in a ledger and gives its unit test a `command:`. With only the old status rule put back, three tests fail, this one among them. Change note: [[CHG-20261111-Waiting-On-You-To-Verify-Lists-A-Test-Only-While-The-Ledger-Owes-It]].

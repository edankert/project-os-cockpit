---
type: "[[task]]"
id: TASK-0846
aliases: ["TASK-0846"]
title: "The validator tests state which findings their fixture repo already had, so they pass under the template's rule for old and new findings"
status: done
phase: "[[PHASE-041-The-Gate-Runs-Where-The-Checks-Are]]"
owner: user:edwin
created: 2026-12-19
updated: 2026-12-19
source: []
parent: "FEAT-0143"
effort: ""
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The validator tests state which findings their fixture repo already had

## Definition of Done
- [x] The 11 tests that failed on 36a0715 pass: seven in `tests/test_ledger_validator.py`, three in `tests/test_surface_orphan.py` and one in `tests/test_review_stale.py`.
- [x] Each test still checks what it was written to check. No test is deleted or skipped, and no assertion accepts "WARN or ERROR".
- [x] `tools/scripts/validate-docs.py`, `src/project_os_cockpit/validate_docs_bundled.py` and the rest of what the template owns under `tools/` are unchanged.
- [x] The whole suite passes. The three changed files pass here (47 tests). Every other test in the suite passed on GitHub's run of 36a0715 (2737 passed), and this commit changes no other file under `tests/` or `src/`; GitHub's run of this commit is the full verdict.

## Steps
- [x] Give each fixture repo a `tools/GRANDFATHERED.yaml` with an `old:` list for the rule the test is about: empty where the test makes a new finding, and naming the finding where the test is about debt the repo already had.

## Notes
CI went red on 36a0715 (run 50518177595: 11 failed, 2737 passed; observed-coverage run 50518177571 failed on the same 11). The cause is the validator that the sync of project-os template 81d8a86 brought in, on purpose (project-os-dev TASK-0231, TASK-0234, TASK-0236; `tools/instructions/STATUSES.md`, "Grandfathering"). After a rule's date, a finding listed under `old:` warns and any other finding is an error. A rule past its date with no `old:` list warns for everything and prints one notice line that names the rule.

The tests build small fixture repos with no `tools/GRANDFATHERED.yaml`. So LEDGER-SEALED, SURFACE-ORPHAN and REVIEW-STALE, all dated 2026-12-17, warned and printed the notice. The notice holds the rule's name, so the tests that collect every line naming the rule got one line too many, and the ledger tests' `_codes` raised IndexError on a line with no `[CODE]`.

The work was done in a separate worktree of the repo, because the main checkout held another session's uncommitted `SNAPSHOT.yaml`.

## Result

The fixture repos in `tests/test_ledger_validator.py`, `tests/test_review_stale.py` and `tests/test_surface_orphan.py` now write a `tools/GRANDFATHERED.yaml`. Its `old:` list is empty where the test makes a new finding, which is an error. In `test_it_warns_rather_than_erroring_on_day_one` it names the orphaned area, which is the debt the repo already had, so that finding warns. No assertion changed.

No declared test command runs these three files, so the pre-push hook passed on 36a0715 while GitHub's full run failed.

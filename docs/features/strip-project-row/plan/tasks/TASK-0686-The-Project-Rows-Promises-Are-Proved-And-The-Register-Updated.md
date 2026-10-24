---
type: "[[task]]"
id: TASK-0686
aliases: ["TASK-0686"]
title: "The project row's promises are proved, the capability register updated, and FEAT-0157 narrowed"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
parent: "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
effort: "S"
due: ""
depends: ["[[TASK-0682-The-Sidecar-Answers-What-The-Strips-Project-Row-Needs-In-One-Request]]", "[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]", "[[TASK-0684-The-Cockpits-Segment-Leaves-The-Line-Above-The-Claude-Prompt]]", "[[TASK-0685-Cockpit-Terminals-Turn-Off-Project-Os-Line-Above-The-Prompt]]", "[[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model]]"]
blocks: []
related: ["[[TASK-0676-The-Lines-Promises-Are-Proved-And-The-Register-Updated]]"]
tests: ["[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]"]
---

# The project row's promises are proved and the register updated

**Waits for:** TASK-0682 to TASK-0685 and TASK-0687.

## Definition of Done
- [x] Each FEAT-0162 acceptance criterion has a test or a TST-0098 step, and each guard has been shown to matter by undoing it once and seeing a test fail.
- [x] `docs/reference/cockpit-capability-register.md` carries the rows in PLAN.md's table, dated, in the same commit as the change note.
- [x] A change note `docs/changes/CHG-YYYYMMDD-*.md` says what a person sees move from the line to the strip.
- [x] TST-0098 is `active` and its steps match what was built; TST-0097 is narrowed or retired as TASK-0684 says.
- [x] PHASE-046's exit criterion about the line is rewritten to the strip, and `docs/PHASES.md`'s row names FEAT-0162.
- [x] Full suites green: `pytest`, `node --test` in `desktop/` after `npm run build`, `claude plugin test .` in the plugin folder; `bash tools/scripts/validate-docs.sh` clean of errors this work caused.

## Steps
- [x] Write the guarantee tests and run the undo checks.
- [x] Write the change note and the register rows.
- [x] Update TST-0098, TST-0097, PHASE-046 and PHASES.md.

## Notes

- **Where each criterion is proved.** 1: TST-0098 step 1 and `test_the_route_answers_every_fact`. 2: `test_needs_you_is_the_badges_total_and_never_worded_as_zero` and `project-row.test.mjs`. 3: the three run tests in `test_project_row.py`. 4: the CI tests there, and project-os's `test-ci-status.sh` for the save during `--wait`. 5: `project-row.test.mjs` (what each part opens) and TST-0098 step 6. 6 and 7: project-os's plugin tests for the switch and `terminal-inherited-env.test.mjs`, plus TST-0098 steps 7 and 10. 8: `test_another_machine_is_refused` and `test_a_failure_is_a_500_and_never_a_zero`. 9: `line.test.ts`. 10: `test_model_pin.py` and `model-warning.test.mjs`. 11: `test_the_route_words_are_project_os_plugins_words` and the RouteReader tests.
- **A gap found here and closed upstream.** Criterion 4 promises CI shown while it runs. `ci-status.py --wait` saved its file only at the end, and with the line off nothing else refreshed it during a run. project-os `411768c` (project-os-dev TASK-0221) saves on each change of state; the cockpit is synced to it. TST-0098's setup and step 4 now name that release.
- TST-0098 step 11 expected the row to cut from the right with the focus item kept; that contradicted decision 4 ("never the test run or CI"). It now describes the order built.

## Verification

- Every guard named in the change note was undone once and a test failed (recorded in TASK-0682 to TASK-0687).
- `pytest`: 2306 passed; `node --test`: 237 pass; plugin tests 51 and 33 pass; `validate-docs.sh`: OK. Rerun after the sync of `411768c` before this task's commit.


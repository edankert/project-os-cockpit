---
type: "[[task]]"
id: TASK-0849
aliases: ["TASK-0849"]
title: "The fleet validator tests check a copy of the whole commit, so a link to a root file is not reported as missing"
status: done
phase: "[[PHASE-041-The-Gate-Runs-Where-The-Checks-Are]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: []
parent: "FEAT-0143"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: ["[[TST-0128-A-Copy-Of-The-Commit-Validates-Clean-And-Is-Never-Written-To]]"]
---

# The fleet validator tests check a copy of the whole commit

## Definition of Done

- [x] The three tests in `tests/test_fleet_validate.py` that failed after commit 18b6c9c pass.
- [x] No assertion is changed, deleted or skipped, and `tools/` is unchanged. On 2026-12-29 the file's 17 tests passed; before the fix 3 of them failed.

## Notes

`_clone_repo` copied only `SNAPSHOT.yaml`, `docs` and `tools` from the commit. Skill files under `tools/` name `CLAUDE.md`, `AGENTS.md` and other files at the repo root, so the validator reported them as missing (the CITATION rule). Those findings were warnings until commit 18b6c9c. That was the first commit after the rule's date, so the pre-commit hook saved the repo's list of old CITATION findings in `tools/GRANDFATHERED.yaml`, and every finding not on the list became an error. The copy now holds the whole commit, as a fresh clone does.

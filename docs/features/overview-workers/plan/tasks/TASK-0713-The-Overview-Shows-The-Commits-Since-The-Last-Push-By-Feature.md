---
type: "[[task]]"
id: TASK-0713
aliases: ["TASK-0713"]
title: "The overview's centre ends with Since the last push: the count, the Push button that refuses a deploy remote, and one row per feature, and FEAT-0168's criteria are proved"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: ["[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]", "[[TASK-0712-The-Sidecar-Groups-The-Commits-Since-The-Last-Push-By-Feature]]"]
blocks: []
related: []
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# The overview's centre ends with Since the last push: the count, the Push button that refuses a deploy remote, and one row per feature, and FEAT-0168's criteria are proved

The third centre section, and the close-out work for FEAT-0168.

## Definition of Done

- [x] Since the last push: the count of commits not pushed and a Push button, then one row per feature with its ID, its number of commits and the latest commit's subject, then "no feature". *Evidence:* `sinceLastPushModel` in the new `since-push.ts`, drawn by `fillSinceLastPush` in `renderer.ts` from `/api/cockpit/unpushed` (TASK-0712). A count that cannot be taken is said in words: "No upstream set" or "No remote", with no button. `desktop/tests/since-push.test.mjs`, "the count and a Push button, then one row per feature".
- [x] The button calls the existing push in `ipc/git.ts`, which refuses a deploy remote; the refusal shows on the section. Nothing pushes without the click. *Evidence:* the section uses `buildPushControl` and `runPush`, the History page's and the fleet's control. A deploy remote gets the disabled "deploy remote" button with no click handler, and the section shows the button's own explanation, so the refusal sentence is still written once; `test_the_push_has_exactly_one_implementation` now counts three surfaces. `buildPushControl` gained an optional `onResult`, so a refused or failed push says so on the section; `runPush` now returns the result. Drawing the section pushes nothing. `desktop/tests/since-push.test.mjs`, "a deploy remote is never offered" and "only the click pushes".
- [x] Renderer tests: the rows from a fixture; the button refusing a deploy remote; nothing drawn when nothing is unpushed. *Evidence:* `desktop/tests/since-push.test.mjs`, 5 tests; "nothing is drawn when nothing is unpushed" also covers an unreachable sidecar. Desktop 303 passed. 25 mutations each failed a test.
- [x] Each of FEAT-0168's 10 criteria is ticked with its proof. *Evidence:* FEAT-0168's Verification, "Each criterion and its proof", names a test for each of the ten. Criterion 3 carries the digest above the three sections, by open question 1.
- [x] The overview is looked at on this repository, on your-sudoku and on one repository without phases. *Evidence:* the live harness against each repository's own sidecar, in a separate Electron instance, on 2026-10-27: this repository, your-sudoku and obsidian-supernote-sync, which has no phase notes. All three drew the three sections from real data. The phase-less one said "No worker is on a phase" and told the reader to click a phase on the left; `whereTexts` now words both for a project without phases, and `where-workers.test.mjs` asserts it. The harness has no Claude session, so the worker sections showed their empty text there.
- [x] TST-0104 is matched to what was built and moved from `draft` to `active`. *Evidence:* Steps 2 and 3 and their expected lines now say what was built: the second click, the shaded line, the row's phase ID opening the page, and the disabled deploy button. An expected line records the digest. Status `active`.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.pages.overview` row completed, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* the `shell.pages.overview` row completed with a dated line, and a log line; [[CHG-20261027-The-Overview-Ends-With-Since-The-Last-Push]].

## Notes

- This takes over from FEAT-0164's TASK-0696, which is superseded.

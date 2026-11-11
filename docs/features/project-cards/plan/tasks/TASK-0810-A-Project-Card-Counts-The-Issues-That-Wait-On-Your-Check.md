---
type: "[[task]]"
id: TASK-0810
aliases: ["TASK-0810"]
title: "A project card's health line says how many of its issues wait on your check, and opens the overview where they are listed"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Edwin 2026-11-11: 'Any issue owing a check by me, should be identified as such in the overview and as part of the worker overview.'"
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: ["[[TASK-0808-The-Overview-Lists-Each-Open-Issue-That-Waits-On-Your-Check]]"]
blocks: []
related: ["[[TASK-0714-The-Shell-Reads-Each-Projects-Health-Line]]"]
tests: []
---

# A project card counts the issues that wait on your check

The projects panel shows one card per project, and none of them says that a project has an issue waiting for Edwin to try a fix. After this task a card's health line says "2 checks for you" when two of the project's issues wait on his check. The IDs are on hover, and a click opens that project's overview, where TASK-0808 lists them.

"Waits on your check" is TASK-0808's rule. The count comes from the project's own sidecar, in `/api/cockpit/project-row` as `checks`, read by the shell with the CI and test facts it already gathers.

## Definition of Done

- [x] `/api/cockpit/project-row` serves `checks`: `{total, ids, text}`, where `text` is "1 check for you" or "N checks for you", and "" at zero. *Evidence:* `project_row.checks_fact`, from `owner_check.issues_waiting`. `test_the_checks_count_is_the_open_issues_that_wait_on_your_check` in `tests/test_project_row.py`, and the route test expects `checks`.
- [x] The shell's project facts carry the count (`checks`, null when unknown), keep it across a missed read like the other facts, and save and load it. *Evidence:* `checksFact` in `desktop/src/ipc/project-facts.ts`, read in `readProjectFacts`, null in `unknownFacts`, parsed in `loadSavedFacts`; `carryFacts` keeps it with the rest. Test: "the issues that wait on your check are read from the project row, and unknown is not 0" in `desktop/tests/project-health.test.mjs`.
- [x] The card's health line has a "N checks for you" part at the left, after CI and tests, with the IDs on hover; a click opens the project's overview. With none, or unknown, nothing is drawn. A change in the count brings back a dismissed card. *Evidence:* `projectHealth` adds the `checks` part and `projectHealthKey` includes its text; `buildAttentionRow` routes it to `~overview`. Tests in `desktop/tests/project-health.test.mjs` and "the issues that wait on your check sit at the left after tests and open the overview" in `desktop/tests/project-cards.test.mjs`.
- [x] A project does not earn a card for its checks alone. A card is still minted only by what mints one today; the count rides on cards that exist. *Evidence:* `projectEarnsCard` is unchanged; the test asserts it is false for a project with checks and nothing else.
- [x] Tests that fail without the change; the register's `shell.projects.panel` and `api.read.project-row` rows say so. *Evidence:* the new tests fail with `project_row.py`, `project-facts.ts` and `project-health.ts` reverted, and the click test fails with only the `~overview` route removed. Register: `shell.projects.panel`, `shell.fleet.project-health` and `api.read.project-row`. Change note: [[CHG-20261111-Issues-That-Wait-On-Your-Check-Show-On-The-Overview-And-The-Worker-Cards]].

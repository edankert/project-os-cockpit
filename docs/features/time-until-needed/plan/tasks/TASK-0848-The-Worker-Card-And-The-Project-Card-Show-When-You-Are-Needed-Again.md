---
type: "[[task]]"
id: TASK-0848
aliases: ["TASK-0848"]
title: "The worker card and the project card show when you are needed again, by the same rules"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
parent: "[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"
effort: "M"
due: ""
depends: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]"]
blocks: []
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]", "[[TASK-0735-Projects-Are-Ordered-By-Their-Last-Change-Not-By-Being-Opened]]"]
tests: ["[[TST-0127-Both-Cards-Follow-The-Same-Rules-For-The-Estimate]]"]
---

# Both cards show when you are needed again

Main's worker card and the project card draw the estimate TASK-0847 serves. One function decides what to show, by the table in [[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again|FEAT-0189]], "When a time shows".

## Definition of Done

- [x] Main's worker card shows a line such as "Back ~14:40 (14:25–15:10)", in local time. Hovering shows `may_need` and when the time was last revised. Past `latest` it says it is later than expected.
- [x] The project card shows "back ~14:40" beside the current activity, for the open project and for the others. Opening a project does not change its card's size (TASK-0742).
- [x] Both cards call the same function, and its tests cover every row of the table, including a `waiting` session whose estimate is still open.
- [x] A changed estimate redraws both cards, and so does the clock passing `latest`.
- [x] A changed estimate leaves the order of the projects alone (TASK-0735) and does not bring back a dismissed card. A test holds each.
- [x] `docs/reference/cockpit-capability-register.md` has the row, in the same commit as the change note, and DES-0017 names the new line. Evidence: row `shell.agents.return-time`; DES-0017, "When you are needed again"; [[CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again]].
- [x] The desktop suite passes, and the change adds no failure to the Python suite. Amended 2026-12-29 from "the suite passes": 11 tests in `test_ledger_validator.py`, `test_review_stale.py` and `test_surface_orphan.py` still fail on local main until it takes in commit `845329df` (TASK-0846) from origin/main. Evidence: desktop 562 passed, 0 failed; TST-0127, 58 passed.

## Notes

- Decided 2026-12-29, after this note was written: when an agent ends its turn with something only Edwin can answer while helpers still run, it first runs `estimate.py --finish`, because he is needed now. A session in a second git worktree shows no estimate in this version. Only the main session estimates, never a sub-agent.
- `project-facts.ts` passes `session` through whole, and `factsDiffer` compares it whole, so a new estimate already counts as a different reading.
- `projectChangeKey` in `project-health.ts` decides the order. It must not read the estimate.

## Outcome

Built on 2026-12-29. `returnNotice` in `worker-cards.ts` decides for both cards. A 30-second tick redraws the other projects' cards when a time passes. Nobody has looked at the cards in a running window yet (TST-0125).

Changed after the implementer's report: when the turn is over and the estimate is still open, main's card reads "Working in the background" instead of "Waiting for you" (`doingLine` in `worker-cards.ts`, a new test in `return-estimate.test.mjs`, DES-0017 and the register updated).

The desktop suite passed (562 of 562). The Python results are in TASK-0847.

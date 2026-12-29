---
type: "[[change]]"
id: CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again
title: "The worker card and the project card show when you are needed again"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/estimates.py","src/project_os_cockpit/agent_hooks.py","src/project_os_cockpit/server.py","src/project_os_cockpit/test_runs.py","desktop/src/renderer/worker-cards.ts","desktop/src/renderer/renderer.ts","desktop/src/renderer/project-health.ts","desktop/src/renderer/renderer.css","tests/test_estimates.py","desktop/tests/return-estimate.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]","[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]","[[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again]]","[[TST-0126-The-Sidecar-Serves-Only-An-Estimate-It-Can-Trust]]","[[TST-0127-Both-Cards-Follow-The-Same-Rules-For-The-Estimate]]","[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]","[[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]"]
---

# Both cards show when you are needed again

## Summary

While an agent works, main's worker card now says when it will need you again, for example "Back ~14:40 (14:25–15:10)". The project's card in the Projects panel says "back ~14:40". Both show nothing when you are needed now.

## What changed

- **The sidecar** reads the session's estimate file, adds `estimate` to the live session on `/api/cockpit/state`, and publishes `cockpit:estimate` when a file changes.
- **The cards** use one function, so they follow the same rules. Past the latest time they say it is later than expected.
- **A finished turn with work still running.** Main's card reads "Working in the background" instead of "Waiting for you".

## What you may notice

- Nothing changes until the cockpit is rebuilt and restarted.
- A project shows a time only after its template sync brings `estimate.py`.

## Impact

No surface note covers the worker cards or the Projects panel.

- **Main's worker card:** one more line with the time and its range; hovering shows what may need you sooner and when the time was revised.
- **The project card:** "back ~14:40" at the end of main's line.
- **Acceptance checks:** no check with a standing pass in `WORKING-macos.json` asserts these lines, so no invalidation event is recorded.

## Verification

- `tests/test_estimates.py` with the desktop wrapper: 31 passed. The TST-0127 command: 58 passed. The whole desktop suite: 562 passed, 0 failed.
- Full Python suite, 2026-12-29: 2810 passed, 17 skipped, 14 failed. Three of the 14, in `tests/test_fleet_validate.py`, are fixed by [[TASK-0849-The-Fleet-Validator-Tests-Check-A-Copy-Of-The-Whole-Commit|TASK-0849]], after which that file's 17 tests passed. The full suite was not run again.
- The other 11, in `test_ledger_validator.py`, `test_review_stale.py` and `test_surface_orphan.py`, still fail on local main until it takes in commit `845329df` (TASK-0846) from origin/main. In an export of that commit the three files gave 47 passed.
- Nobody has looked at the cards in a running window. [[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again|TST-0125]] has not been run.

## Documentation Coverage (All Types Considered)

- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: new
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Edwin rebuilds and restarts the cockpit and runs TST-0125; then the independent review of FEAT-0189.
- [ ] Bring local main up to origin/main for TASK-0846.

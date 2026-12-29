---
type: "[[change]]"
id: CHG-20261229-A-Running-Helper-No-Longer-Calls-You-And-The-Cards-Say-How-Long-You-Are-Free
title: "A running helper no longer calls you, the cards lead with the time left, and one line says how long you are free"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/helpers.py","src/project_os_cockpit/agent_hooks.py","src/project_os_cockpit/estimates.py","src/project_os_cockpit/server.py","desktop/src/ipc/shown-agent-state.ts","desktop/src/ipc/agent-state-poller.ts","desktop/src/ipc/agents-fleet.ts","desktop/src/renderer/cache-temperature.ts","desktop/src/renderer/worker-cards.ts","desktop/src/renderer/project-health.ts","desktop/src/renderer/renderer.ts","desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0850-A-Running-Helper-Does-Not-Make-The-Cockpit-Say-You-Are-Needed]]","[[TASK-0851-The-Cards-Lead-With-The-Time-Left-And-Never-Show-A-Time-That-Has-Passed]]","[[TASK-0852-One-Line-Above-The-Projects-Says-How-Long-You-Are-Free]]","[[CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again]]","[[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again]]","[[TST-0127-Both-Cards-Follow-The-Same-Rules-For-The-Estimate]]","[[TST-0129-A-Running-Helper-Does-Not-Call-You]]","[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
---

# A running helper no longer calls you, and the cards say how long you are free

## Summary

A turn that ends while a helper agent still works no longer turns the project's dot amber or sends a macOS notification. Both cards now say the time left first, and a new line above the projects says how long you are free and which project needs you next.

## What changed

- **A running helper.** A helper is a sub-agent or a workflow; a background shell command does not count. A question, a permission prompt, a card filed with `cockpit ask` and a finished estimate still call you. So does a helper that is silent for 10 minutes (`COCKPIT_AGENT_STATE_DECAY_SECONDS` changes the time). The prompt queue still delivers while a helper works.
- **The words on the cards.** "Needs you in ~25 min · 14:40 (14:25–15:10)", then "Any moment, by 15:10", then "12 min over, was 14:40". Main's card also says how far the expected time has moved. With no estimate, a job of 5 minutes or more reads "Working for 12 min, no time given".
- **The free line.** For example "Free for ~25 min · project-os-dev is next". It never says "Free" while something waits for you.

## What you may notice

- Nothing changes until the cockpit is rebuilt and restarted.
- When no sidecar runs, the installed hook's fallback file has no `helper_running`, so there a turn that ends still calls you.
- In a narrow panel a long free line is cut at two lines, after the time.

## Impact

No surface note covers the worker cards, the Projects panel or the notification.

- **The project's dot and notifications:** they call you when the helper is done, not when main hands work to it.
- **Main's worker card:** the time left comes first, and "Working in the background" shows while a helper works.
- **The project card:** "~25 min", "any moment" or "12 min over" at the end of main's line.
- **The Projects panel:** one new line at the top.
- **Acceptance checks:** TST-0064, TST-0065 and TST-0094 have a standing pass and watch the dot or the fleet list, but none runs a background helper, so no invalidation event is recorded.

## Verification

Run on 2026-12-29.

- Desktop suite (`npm run build && node --test tests/*.test.mjs`, in a scratch copy): 589 passed, 0 failed. One earlier run had 1 failure in `shell-secret.test.mjs`, a port test this work does not touch; eight runs after it were clean.
- `tests/test_helper_running.py`, `tests/test_agent_hooks.py` and `tests/test_estimates.py`: 107 passed, after the last fix.
- Cockpit plugin tests: 84 passed.
- The TST-0127 and TST-0129 commands, run again at close-out on exactly the committed files: 85 desktop tests passed, and `test_helper_running.py` with `test_estimates.py` gave 78 passed. Both tests carry a `command:`, so their notes hold no verdict.
- Full Python suite, run during the implementation: 14 failures. 11 are in `test_ledger_validator.py`, `test_review_stale.py` and `test_surface_orphan.py`, and fail because local main lacks commit `845329df`. The other 3 came from an old `desktop/dist` or from editing during the run, and passed when run again.
- **Nobody has seen the cards, the free line or the notification in a running window.** [[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again|TST-0125]] has not been run.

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

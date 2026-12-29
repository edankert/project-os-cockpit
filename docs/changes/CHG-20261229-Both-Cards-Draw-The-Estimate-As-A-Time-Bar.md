---
type: "[[change]]"
id: CHG-20261229-Both-Cards-Draw-The-Estimate-As-A-Time-Bar
title: "Both cards draw the estimate as a time bar with a soft end"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TASK-0855-Both-Cards-Draw-The-Estimate-As-A-Time-Bar-With-A-Soft-End]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/estimates.py","desktop/src/renderer/worker-cards.ts","desktop/src/renderer/project-health.ts","desktop/src/renderer/renderer.ts","desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again]]","[[CHG-20261229-A-Running-Helper-No-Longer-Calls-You-And-The-Cards-Say-How-Long-You-Are-Free]]","[[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again]]","[[TST-0126-The-Sidecar-Serves-Only-An-Estimate-It-Can-Trust]]","[[TST-0127-Both-Cards-Follow-The-Same-Rules-For-The-Estimate]]","[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
---

# Both cards draw the estimate as a time bar with a soft end

## Summary

The worker card and the project card now draw when you are needed again as a bar, next to the words. You can see at a glance how far along each project's job is, and how sure the agent is about the end.

## What changed

- **The bar.** The time gone is in main's colour, the range the job could finish in is striped, a thin mark is the expected time, and time past the range is amber. The project card's bar is 44 by 4 px, with a plain tint for the range and no mark.
- **It moves on its own.** Every 30 seconds the bar is moved where it is, without redrawing the projects panel.
- **The sidecar** adds `started`, the job's start time, to `estimate` on `/api/cockpit/state`. A missing, damaged or too late one is served as `null`, and the words still show.

## What you may notice

- Nothing changes until the cockpit is rebuilt and its sidecars are restarted. With an older sidecar the words show without a bar.
- A screen reader hears the words once and not the bar.

## Impact

No surface note covers the worker cards or the Projects panel.

- **Main's worker card:** a bar directly under the time line.
- **The project card:** a small bar just before the time left on main's line; the card keeps its height.

## Verification

Run on 2026-12-29.

- Desktop suite (`npm run build && node --test tests/*.test.mjs`): 600 passed, 0 failed.
- `tests/test_estimates.py`: 44 passed.
- Both cards were rendered by the built code and CSS in a headless browser at 239 px and 300 px, in light and dark, for: on track, inside the soft end, over, moved later and no estimate. Each project-card line stayed 17 px high, with the activity text cut and the time whole.
- **Nobody has seen the bar in a running window.** [[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again|TST-0125]] has not been run.

## Documentation Coverage (All Types Considered)

- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: deferred

## Follow-ups
- [ ] Edwin rebuilds and restarts the cockpit and runs TST-0125; then the independent review of FEAT-0189.

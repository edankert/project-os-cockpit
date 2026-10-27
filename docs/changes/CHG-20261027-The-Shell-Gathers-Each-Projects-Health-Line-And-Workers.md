---
type: "[[change]]"
id: CHG-20261027-The-Shell-Gathers-Each-Projects-Health-Line-And-Workers
title: "Every window now receives each project's card facts: CI, the latest test run, whether its sidecar needs a restart, and its workers and their cost"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0714-The-Shell-Reads-Each-Projects-Health-Line]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "9487dbe"
pr: ""
impacts: ["src/project_os_cockpit/project_row.py", "desktop/src/ipc/project-facts.ts", "desktop/src/ipc/fleet-health.ts", "desktop/src/renderer/project-health.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# The shell gathers each project's health line and workers

## Summary

Every window now receives, for each project, what its project card will show. Nothing on screen changes yet: [[TASK-0715]] draws the cards from this.

Each project's row on `fleet:health` now carries `facts`, read from that project's own sidecar every 15 seconds:

- **CI and the latest test run**, from a new `health` block on `/api/cockpit/project-row`.
- **Whether the sidecar needs a restart**, from `/api/cockpit/runtime`'s `sidecar_stale`.
- **The live session and its agents**, from `/api/cockpit/state`, the same answer the right pane's worker cards are built from.

The counts of files not committed and commits not pushed were already on the row, from the fleet's git pass.

In the renderer, `projectHealth` turns one row into the card's values:

- a dot for each worker still at work, in its colour;
- the workers' total cost, such as "$47.25": main's statusline reading plus each agent's estimate, finished agents included;
- a one-line summary, such as "3 workers · planner waiting for your permission";
- the health line, in DES-0017's order: CI, tests, "2 not committed", "25 not pushed" ("not deployed" for a deploy remote), and "restart to update".

The workers come from `workerCards`, the function the right pane's cards use, so a worker's colour and cost are worked out in one place.

## The card says green, the strip does not

The strip above the terminal names CI only while it runs or after it failed, and the test run only for ten minutes after it ends. That suits a row about the open project. A project card is different: it is the only place another project's state is shown, and a card that said nothing about CI could not be told from one whose CI is unknown.

So the new `health` block says green ("✓ CI", "✓ tests 44/44") and keeps the latest test run however old it is. Red CI names its workflows and how long ago the newest failure finished, "CI link-check · 1 d". The strip's own `ci` and `tests` facts are unchanged.

## Unknown is never 0

- **A project with no sidecar, or one that does not answer**, has `live: false` and every fact `null`. Its card says only what git said.
- **A failed state read is not a session that stopped.** `sessionKnown` tells the two apart.
- **A runtime answer without `sidecar_stale`** is unknown, not fresh, so it does not say "restart to update" or hide it.
- **A workflow that never finished** is not green.
- **No cost reading** is left out, not drawn as $0.00.

## "Older than the cockpit" (FEAT-0169, decision 2)

Decision 2 said the shell would compare the sidecar's start time with the build time of the cockpit's bundled sidecar. The value that exists is `/api/cockpit/runtime`'s `sidecar_stale`. Every workspace's sidecar runs the cockpit's own Python package, and the flag compares the sidecar's start time with that package's newest `.py` file. Python has no build step, so that file time is the build time. The shell uses the flag as served and keeps no second definition of "behind".

## Impact

- **Sidecar**: `project_row.health_fact` and its `health` key on `/api/cockpit/project-row`.
- **Shell**: the new `ipc/project-facts.ts` reads the three routes with a 1.5-second timeout each; `fleet-health.ts` keeps the readings in their own map, composes them into each row as it does git, and sends `fleet:health` only when a card would change.
- **Renderer**: the new `renderer/project-health.ts`, loaded before `renderer.js`.
- **Capability register**: `shell.fleet.project-health` is new and `api.read.project-row` gains a dated line, with a log line.
- **Load**: three loopback reads per running sidecar every 15 seconds.

## Verification

- **Tests:** desktop 312 passed; pytest 2403 passed, 17 skipped.
  - `desktop/tests/project-health.test.mjs`, 6 tests, runs the built `project-facts.js` with a stand-in fetcher and the built `worker-cards.js` and `project-health.js`. It covers the three routes and no others, a sidecar behind its code, no sidecar and an unreachable one giving unknowns, a record from fixtures with its health line in order, a held prompt named in the summary, and the facts riding `fleet:health` only on a change.
  - `tests/test_project_row.py` gains 4 tests for the `health` block: red CI with its age and green said, a running workflow, unknown CI and no run as `None`, and the latest run kept however old.
- **Mutations:** 25 mutations each failed a test. Among them: no sidecar read as live, a missing `sidecar_stale` read as fresh, a failed state read as known, finished agents given dots, no cost drawn as $0.00, an unknown count drawn as 0, a deploy remote said as pushed, a never-finished workflow read as green, and the test run expiring as on the strip.
- **Live read:** a sidecar on this repository answered `{"ci": "CI link-check · 1 d" (failed), "tests": "tests 44/44" (passing)}`, `sidecar_stale: false`, and no session.

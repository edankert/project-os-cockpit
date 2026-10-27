---
type: "[[change]]"
id: CHG-20261027-The-Overview-Shows-Where-The-Workers-Are
title: "The overview shows where the workers are: a row of squares per phase a worker is on, each worker's ring on its note, and a phase clicked on the left adds its row"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]", "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "cdeaf87"
pr: ""
impacts: ["desktop/src/renderer/where-workers.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[CHG-20261027-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"]
---

# The overview shows where the workers are

## Summary

The overview's centre has a second section, below Now, in detail: **Where the workers are**. It shows how far each phase has got and which worker is where, as DES-0017's plate 1 draws it.

- **One row per phase a worker is on.** The row starts with the phase's ID in its type's colour and its title. Then come one square per note in the phase, each feature followed by its tasks, then the phase's notes outside any feature. The row ends with the phase's tasks done out of all, "32/42".
- **Each worker's ring sits on the square of the note it is on**, in the worker's colour, as on its card in the right pane. When two workers are on one note, the square carries one ring, and its hover names both.
- **A click on a phase in the left pane adds its row**, so Edwin can look at a phase nobody is working on. A second click takes the row away, unless a worker is on that phase. The phase's line on the left is shaded while its row is shown.
- **A project with no phase notes** gets one row of the workers' own notes, with no phase named.

The rows sit on a grid with fixed columns, so every row's squares start at the same point.

## One click changed

On the project overview, a click on a phase in the left pane used to open the phase's page. Now it only adds or removes the phase's row. The phase's page opens from the phase's ID at the start of its row. On every other page, the click still opens the phase's page.

The rows added by clicks are kept until the app restarts. They are not saved.

## Impact

- **Renderer**: the new `where-workers.ts` decides the rows; `buildWhereWorkers` and `buildWhereRow` in `renderer.ts` draw them. The section redraws when the worker cards change a square or a ring, and not on the clock. No sidecar change: the rows come from `/api/cockpit/stats` phases and each worker's `on` on `/api/cockpit/state`.
- **Capability register**: dated lines on `shell.pages.overview` and `shell.overview.phase-list`, and a log line.

## Verification

- **Tests:** desktop 298 passed; pytest 2392 passed, 17 skipped.
  - `desktop/tests/where-workers.test.mjs`, 5 tests, runs the built `where-workers.js` and the built `buildWhereWorkers`, `buildWhereRow` and `togglePhaseRow` against a fake DOM. It covers the rows and their order, the squares and the count, the rings and their colours, the click that adds and removes a row, the no-phase case, and the redraw.
  - `desktop/tests/phase-list.test.mjs`: the click test now expects the row toggled on the overview, and a new test expects the phase's page opened elsewhere and the shown phase shaded.
- **Mutations:** 28 mutations each failed a test. Two survived the first run, a phase's loose notes dropped and the redraw call removed, and the tests were tightened until both failed.
- **Screenshot:** a mock section against the built stylesheet showed two phases with aligned squares and three rings.

---
type: "[[change]]"
id: CHG-20261027-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search
title: "The test run and CI leave the top bar for the project cards; the page badges already count only waiting items"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0716-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]"]
commit: "e18ffc3"
pr: ""
impacts: ["desktop/src/renderer/index.html", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/project-row.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Projects-Panel-Shows-Each-Projects-Workers-And-Health]]", "[[CHG-20261026-Each-Row-Above-The-Terminal-Shows-That-Workers-Context-Cache-And-Cost]]"]
---

# The top bar holds only the page icons and search

## Summary

The test run and CI are no longer at the right of the top bar. Each project's card in the projects panel shows both on its health line ([[TASK-0715]]), for every project, not only the open one.

The top bar now holds the page icons, back and forward, the search box, the pin star and the pane toggles. Its right side cell is empty and the same width as the left, so the controls sit centred again.

## The badges did not need to change

Each page badge already counts only that page's waiting items, and commits not pushed already count on no badge. [[TASK-0697]] did both in the sidecar when Edwin chose [[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You|ADR-0045]]. The renderer draws the counts as served. On this repository the badges read overview 2, intent 2 and issues 3, the sidecar's total of 7, while 74 commits not pushed sit in `not_counted`.

## What went

- `#project-row` in the top bar, `renderer/project-row.ts`, and `refreshProjectRow`, `drawProjectRow` and their timers and call sites in `renderer.ts`.
- The row's CSS, and the wider right side cell it needed.
- `desktop/tests/project-row.test.mjs`. Its one test of the shell's other-projects count (`ipc/needs-others.ts`, still served on `needs:others`) moved to `desktop/tests/needs-others.test.mjs`.

`/api/cockpit/project-row` stays. The project cards read its `health` block, and its other facts stay registered as `api.read.project-row`.

The capability register retires `shell.agents.project-row`, which held the top-bar placement, with a log line.

## Verification

- **Tests:** desktop 316 passed; pytest 2403 passed, 17 skipped.
  - `desktop/tests/top-bar.test.mjs`, 2 tests. The first checks that the page has no `#project-row` and does not load project-row.js, that the renderer has none of the row's code, and that the stage keeps two side cells. The second runs the built `refreshObligationBadges`: each badge equals its view, the badges add up to `total`, uncounted rows add none, and a view that falls to zero loses its badge and its sentence.
  - The sidecar's own tests already assert `total` equals the sum of the views (`test_obligations.py` and four others).
- **Mutations:** 4 mutations each failed a test: the row element back, one side cell, a badge one too high, and a badge drawn at zero.
- **Looked at:** the live harness against this repository's sidecar showed no CI or test-run text in the top bar, the search box centred, and the three badges above.

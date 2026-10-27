---
type: "[[change]]"
id: CHG-20261027-The-Now-In-Detail-Cards-Share-The-Width-And-A-Phases-ID-Opens-Its-Page
title: "The Now, in detail cards share the overview's full width, and a phase's ID in the left pane opens the phase's page"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0722-The-Now-In-Detail-Cards-Share-The-Width-And-A-Phases-ID-Opens-Its-Page]]"]
commit: "cae35b2"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[CHG-20261027-The-Overview-Shows-Where-The-Workers-Are]]"]
---

# The Now, in detail cards share the width, and a phase's ID opens its page

## Summary

Two changes on the overview, from what Edwin saw after the restart.

- **The Now, in detail cards share the centre's full width.** One card fills it, two take half each, three a third. Below 300px each, the cards wrap onto the next line. Until now one card stayed 300px wide, because the grid used `auto-fill`, which keeps empty columns; it now uses `auto-fit`, which collapses them.
- **A phase's ID in the left pane opens the phase's page.** Since [[TASK-0711]], a click on a phase in the overview's left pane adds its row to Where the workers are. The only way left to the phase's own page was the small ID at the start of that row. Now the ID in the left pane opens the page too, and a click on the rest of the row still adds or removes the row. The row's tooltip says both. Off the overview, a click on any part of the row opens the page, as before.

Selecting a worker card never opened a phase's page; it shows that worker's note in the right pane.

## Verification

- **Tests:** desktop 324 passed. `phase-list.test.mjs` gains two tests: on the overview the ID opens the page without toggling the row, and off the overview the ID has no click of its own. `now-detail.test.mjs` now pins `auto-fit`.
- **Mutations:** 5 mutations each failed a test: `auto-fill` restored, the ID's click reaching the row, the ID opening nothing, the ID's door on every page, and the row's tooltip losing its hint.
- **Capability register:** dated lines on `shell.pages.overview` and `shell.overview.phase-list`.

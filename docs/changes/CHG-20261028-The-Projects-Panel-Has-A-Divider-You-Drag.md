---
type: "[[change]]"
id: CHG-20261028-The-Projects-Panel-Has-A-Divider-You-Drag
title: "The Projects panel has a divider you drag up and down"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0747-The-Projects-Panel-Has-A-Divider-You-Drag-Up-And-Down]]"]
commit: "a816934"
pr: ""
impacts: ["desktop/src/renderer/index.html", "desktop/src/renderer/renderer.css", "desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# The Projects panel has a divider you drag up and down

## Summary

The line above the Projects panel, at the bottom of the left pane, is now a divider you can drag. Up makes the panel taller and the note tree shorter; down does the reverse. Before, the panel's height followed its cards, up to 45% of the pane, and could not be changed.

- The panel stays at least 60 px tall and leaves the tree at least 96 px, also when the window is made smaller later.
- The height is remembered across restarts, like the pane widths.
- A double-click on the divider forgets the height, and the panel follows its cards again.
- The divider shows only while the panel does.

## Risk scan

None applies. The height is a convenience in the window's storage (`cockpit:projects-height`); storage that fails or holds rubbish leaves the panel following its cards.

## Verification

- `desktop/tests/project-cards.test.mjs`, "the line above the Projects panel drags it taller and shorter…": a drag up and down, both limits, the memory across a restart, the double-click, rubbish and failing storage. "the divider straddles the panel's top line…": its place in the page, the cursor, hidden with the panel, the CSS limits.
- Drawn in the live harness, following its cards and dragged to 600 px.
- 13 mutations each fail a test.
- Desktop 363 passed.

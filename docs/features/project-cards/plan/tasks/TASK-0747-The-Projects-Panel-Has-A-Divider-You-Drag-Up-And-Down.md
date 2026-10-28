---
type: "[[task]]"
id: TASK-0747
aliases: ["TASK-0747"]
title: "The Projects panel has a divider you drag up and down"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"Can we make the projects section divider slide up and down?\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0738-Each-Project-Card-Has-A-Line-Around-It]]"]
tests: []
---

# The Projects panel has a divider you drag up and down

The Projects panel sits at the bottom of the left pane, under the note tree. Its height followed its cards, up to 45% of the pane, and nothing let you change it. Edwin asked for its divider, the line above "Projects", to slide up and down.

Now the line above the panel is a divider, like the ones between the panes:

- dragging it up makes the Projects panel taller and the tree shorter, and dragging it down does the reverse;
- the panel stays at least 60 px tall, and leaves at least 96 px for the tree; a window made smaller later keeps that 96 px;
- the height is remembered across restarts, in the window's storage like the pane widths;
- a double-click on the divider forgets the height, so the panel follows its cards again, up to 45%.

## Definition of Done

- [x] A divider at the top of the Projects panel resizes it by dragging, within 60 px and the pane's height less 96 px; it shows only while the panel does. *Evidence:* `#splitter-projects` just before `#ws-attention` in `index.html`; `attachProjectsSplitter` resizes with `clampProjectsHeight` (60 px floor, pane less 96 px); `.splitter-projects:has(+ .ws-attention[hidden])` hides it with the panel; `.ws-attention.has-height` holds the height with `max-height: calc(100% - 96px)`.
- [x] The height survives a restart; a double-click returns the panel to following its cards; storage that fails or holds rubbish changes nothing. *Evidence:* `setProjectsHeight` stores `cockpit:projects-height`, the start-up block restores a stored height of 60 px or more through `loadStoredWidth`, and `dblclick` calls `setProjectsHeight(null)`; every storage call is caught.
- [x] Tests cover the drag, the limits, the memory and the reset; a mutation fails a test. Drawn in the live harness. The register has a dated line, and a change note is written. *Evidence:* `project-cards.test.mjs` "the line above the Projects panel drags it taller and shorter…" and "the divider straddles the panel's top line…". 13 mutations each fail a test. Drawn in the live harness at its own height and dragged to 600 px. Desktop 363 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261028-The-Projects-Panel-Has-A-Divider-You-Drag]].

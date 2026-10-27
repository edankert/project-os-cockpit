---
type: "[[task]]"
id: TASK-0722
aliases: ["TASK-0722"]
title: "The Now, in detail cards share the centre's full width, and a phase's ID in the overview's left pane opens the phase's page"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27, after the restart, moving around the cockpit"
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The Now, in detail cards share the width, and a phase's ID opens its page

Edwin, moving around the cockpit after the restart, found two things on the overview.

1. **The cards are too small.** "The now in detail section [shows] a card but this card is way too small; can we make it so the cards take up the full width, so if there is only one card it takes up the full width, 2 each card takes up 50%." The cause: `.nd-cards` is `repeat(auto-fill, minmax(300px, 1fr))`, and `auto-fill` keeps empty columns, so one card stays 300px wide.
2. **Nothing says how to reach a phase's page.** "It is unclear how you move from the overview page to the phase detail page; is this when you select another worker?" It is not. Since TASK-0711, a click on a phase in the overview's left pane adds its row to Where the workers are, and the only door left is the small phase ID at the start of that row.

## Definition of Done

- [x] One card fills the centre's width, two take half each, three a third, down to the 300px minimum, below which the cards wrap. *Evidence:* `.nd-cards` is `repeat(auto-fit, minmax(300px, 1fr))`; `now-detail.test.mjs`, "the cards sit side by side…", pins `auto-fit`.
- [x] In the overview's left pane, a click on a phase's ID opens the phase's page (`~overview/<PHASE>`). A click on the rest of the row still adds or removes its row in Where the workers are. Each part's tooltip says which. *Evidence:* `buildPhaseListRow` gives the ID its own click on the overview, which stops at the ID; `phase-list.test.mjs`, two new tests.
- [x] Renderer tests for both, and the capability register's overview row says how a phase's page is reached. *Evidence:* desktop 324 passed; 5 mutations each failed a test. Register: dated lines on `shell.pages.overview` and `shell.overview.phase-list`; [[CHG-20261027-The-Now-In-Detail-Cards-Share-The-Width-And-A-Phases-ID-Opens-Its-Page]].

## Notes

- `buildPhaseListRow` in `renderer.ts` draws the left pane's rows; `togglePhaseRow` adds the row.


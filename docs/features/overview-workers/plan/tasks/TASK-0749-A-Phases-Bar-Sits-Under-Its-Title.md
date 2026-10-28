---
type: "[[task]]"
id: TASK-0749
aliases: ["TASK-0749"]
title: "An active phase's bar sits under its title, thicker, and the phases have more room between them"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin 2026-10-28: \"I don't really like the way the phase progress bars are shown on the overview page left pane, they look more like a border/line not really connected to the phase. can you suggest other options?\""
  - "Edwin 2026-10-28, choosing from six drawn options (https://claude.ai/artifact/Ji7VXuwzQQMiV7DcaCEuJP): \"Let's go with B.\""
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"]
tests: []
---

# An active phase's bar sits under its title

In the overview's left pane, each active phase's progress bar ran the full width of the pane under its title, 4 px tall, 3 px below the title. Edwin found it looked "more like a border/line not really connected to the phase". An empty bar looked like a rule between two phases.

Six ways were drawn with the real phases, and Edwin chose B:

- the bar starts under the phase's title, not under its ID, so it lines up with the words it belongs to;
- it sits 2 px below the title, and is 6 px tall with round ends;
- each active phase has 9 px below it, so the space between phases is wider than the space inside one.

The percentage stays at the right end of the bar, and "1 item left · close out" stays under the row at its left edge. The row's parts and their order do not change: only the layout does. The bar's start follows the ID's real width, so a four-digit ID such as `PHASE-0007` lines up as well as `PHASE-045`.

## Definition of Done

- [x] The bar starts where the title starts, 2 px below it, 6 px tall with round ends; an active phase has 9 px below it; the hint keeps the left edge. *Evidence:* `.pl-phase.is-active` is a three-column grid (ID, title, dots) with `row-gap: 2px` and `padding-bottom: 9px`; its first line is `display: contents`; `.pl-progress` spans columns 2 to the end, `.pl-hint` all three; `.pl-progress .pl-bar` is 6 px with 3 px corners.
- [x] The row's parts and their order are unchanged; the folded Planned and Completed lines are unchanged. *Evidence:* only `renderer.css` changed; the test checks the row's children and their classes; the folded lines carry no grid rule.
- [x] Drawn in the live harness beside option B; tests hold the layout; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* drawn beside option B from the same harness. `phase-list.test.mjs` "an active phase's bar starts under its title…"; 8 mutations each fail a test. Desktop 364 passed. Register: dated line on `shell.overview.phase-list`; [[CHG-20261028-A-Phases-Bar-Sits-Under-Its-Title]].

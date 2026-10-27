---
type: "[[task]]"
id: TASK-0738
aliases: ["TASK-0738"]
title: "Each project card has a line around it, as the worker cards do"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin, 2026-10-27: \"I think we need a line around all of the project cards now, because it is more difficult to identify what makes up a card. review and suggest options\""
  - "Edwin, 2026-10-27, choosing from four drawn options: \"go with A\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0737-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page]]"]
tests: []
---

# Each project card has a line around it

After TASK-0737 gave each worker a line of its own, a card in the Projects panel could be six lines tall, and Edwin found it hard to see where one card ended and the next began. Four options were drawn on the same five cards: a line around each card (A), a filled card with no line (B), a line between cards (C), and a line with a fill (D). Edwin chose A.

A is how the worker cards in the right pane are boxed: a 1 px border in the border colour, rounded corners of 8 px, and the page background inside. The cards are 6 px apart, more than the 3 px between lines inside a card. The open project's border turns blue, with a second pixel of blue around it, instead of the outline it had. Hovering a card darkens its border, as on a worker card.

A permission prompt in the same panel stays a plain row. Edwin did not want a box around it ([[TASK-0670-A-Permission-Prompt-Sits-In-The-Needs-You-List-Like-Its-Other-Rows]]), and this request named the project cards; whether it should now match them is his to say.

## Definition of Done

- [x] Each project card has the line, the corners and the 6 px gap; a permission prompt stays a plain row. *Evidence:* `.ws-attention-row` in `renderer.css`: 1 px border, 8 px corners, the page background; `.ws-attention-scroll` gap 6 px. `.ws-approval-row` is unchanged, so `approval-card.test.mjs` still holds TASK-0670's plain row.
- [x] The open project's card is outlined in blue on its border. *Evidence:* `.ws-attention-row.is-open` sets a blue border and a 1 px blue ring, in place of the outline.
- [x] Drawn in the live harness at the panel's real width. *Evidence:* five project cards and a permission prompt at 239 px: each card's edge is clear, the open one blue, the prompt a plain row above them.
- [x] Tests: the rules are in the built stylesheet; a mutation fails a test. *Evidence:* `project-cards.test.mjs`, "each card has a line around it"; 3 mutations each fail it. Desktop 352 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261027-Each-Project-Card-Has-A-Line-Around-It]].

---
type: "[[task]]"
id: TASK-0731
aliases: ["TASK-0731"]
title: "Session details open in the right pane, under the worker cards, instead of above the terminal"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'The session details still open up above the terminal, should be below the workers section.'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]"]
tests: []
---

# Session details open under the worker cards

TASK-0703 moved the "Session details ▾" button under the worker cards in the right pane, but left the panel it opens above the terminal, in the centre column. Clicking a button in the right pane opened something in another column. Edwin: it should open below the workers section.

## Definition of Done

- [x] The details panel (`#agent-strip-detail`) sits inside the workers section, under its flags row, and opens there. *Evidence:* `#agent-strip-detail` moved into `#worker-cards`, after `#worker-cards-flags`. In the live harness, opening it put it at the bottom of the workers section, under "Session details".
- [x] Nothing is left above the terminal: the terminal sits directly under the centre, as TASK-0703 meant. *Evidence:* `index.html` has nothing between the centre and `#terminal-pane`.
- [x] The panel fits the right pane's width and is not capped at a short scrolling box; the right pane scrolls. *Evidence:* the `max-height`, `overflow-y` and background are gone from `.agent-strip-detail`; it takes the pane's width (255 px in the harness).
- [x] Tests: the worker-cards test that pinned the panel above the terminal now pins it inside the workers section, after the button. *Evidence:* `worker-cards.test.mjs` pins the panel after its button inside the workers section, and nowhere above the terminal; the test fails against the previous `index.html`. Desktop 340 passed. Register: dated line on `shell.agents.worker-cards`; [[CHG-20261027-Session-Details-Open-Under-The-Worker-Cards]].

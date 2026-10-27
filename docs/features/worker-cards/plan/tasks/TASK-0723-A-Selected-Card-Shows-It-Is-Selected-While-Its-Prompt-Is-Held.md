---
type: "[[task]]"
id: TASK-0723
aliases: ["TASK-0723"]
title: "A worker card shows it is selected while its permission prompt is held"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27, after the restart, moving around the cockpit"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# A selected card shows it is selected while its prompt is held

Edwin: "I have been unable to select the main worker when it was in waiting for you mode."

The likely cause: the click does select the card, but nothing shows it. `.wk-card.is-held` comes after `.wk-card.is-selected` in `renderer.css` with the same specificity, so the held card's red border and outline replace the selection outline in the worker's colour.

## Definition of Done

- [x] A card that is held and selected shows both: the red border of the held prompt, and the selection ring in the worker's colour outside it. *Evidence:* the new `.wk-card.is-held.is-selected` rule draws `0 0 0 1px` red and then `0 0 0 3px var(--wc)`.
- [x] Clicking a held card selects it, the same as any other card. *Evidence:* `buildWorkerCard` makes a card selectable from the route alone; it already did, so the click was working and only its result was hidden.
- [x] A renderer test that the held card is selectable and carries both classes, and a style test that a held, selected card's rule draws the worker's colour. *Evidence:* `worker-cards.test.mjs`, "a held card can be selected, and shows it is"; 3 mutations each failed a test (no rule, no ring, held made unselectable). Desktop 325 passed.


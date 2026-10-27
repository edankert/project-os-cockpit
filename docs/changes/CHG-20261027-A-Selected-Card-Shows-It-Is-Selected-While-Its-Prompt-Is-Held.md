---
type: "[[change]]"
id: CHG-20261027-A-Selected-Card-Shows-It-Is-Selected-While-Its-Prompt-Is-Held
title: "A worker card shows it is selected while its permission prompt is held"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0723-A-Selected-Card-Shows-It-Is-Selected-While-Its-Prompt-Is-Held]]"]
commit: "8dcf609"
pr: ""
impacts: ["desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# A selected card shows it is selected while its prompt is held

## Summary

A worker card in the right pane now shows that it is selected while its permission prompt is held. It keeps the red outline of the held prompt, and the selection ring in the worker's colour is drawn outside it.

Edwin could not select the main worker while it was waiting for him. The click did select it, and the context above did switch to main's note. But the card looked the same: the held card's red border and outline came later in the stylesheet than the selection outline, with the same weight, so they replaced it.

## Verification

- **Tests:** desktop 325 passed. `worker-cards.test.mjs` gains "a held card can be selected, and shows it is".
- **Mutations:** 3 mutations each failed a test: the new rule removed, the ring dropped from it, and a held card made unselectable.
- **Not looked at live:** the live harness cannot hold a permission prompt, so the ring was checked in the stylesheet, not on screen. Edwin's next held prompt is the first sight of it.
- **Capability register:** a dated line on `shell.agents.worker-cards`.

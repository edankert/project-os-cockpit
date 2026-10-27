---
type: "[[change]]"
id: CHG-20261027-The-Project-Cards-Lose-The-Left-Bar-And-Get-The-Dot-Back
title: "The project cards lose the left-edge bar, and the failed-CI line before it, and get the round state dot back"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0728-The-Project-Cards-Lose-The-Left-Bar-And-Get-The-Dot-Back]]"]
commit: "e9eb409"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/project-health.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-Each-Project-Card-Has-A-Status-Bar-On-Its-Left-Edge]]"]
---

# The project cards lose the left bar and get the dot back

## Summary

A project card no longer has a coloured bar on its left edge. The round dot beside the project's name is back, coloured by the session's live state as before.

[[CHG-20261027-Each-Project-Card-Has-A-Status-Bar-On-Its-Left-Edge|TASK-0726]] had replaced the dot and the failed-CI line with one status bar. Edwin, seeing it: the bar tried to show two different things, and what it showed is already on the card. A failed CI run is the red ✕ on the card's health line, a worker at work is its summary line, and a held prompt is its own red row. So the failed-CI line goes too, not only the bar.

The open project keeps its blue outline, and the last-active order is unchanged.

## Verification

- **Tests:** desktop 332 passed. `project-cards.test.mjs` checks that a card has no edge class and has the dot, and that no stylesheet rule draws an inset edge on a card.
- **Mutations:** 3 mutations each failed a test: the dot removed, the edge class restored, an edge rule restored.
- **Capability register:** a later dated line on `shell.projects.panel`.

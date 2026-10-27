---
type: "[[change]]"
id: CHG-20261027-Each-Project-Card-Has-A-Status-Bar-On-Its-Left-Edge
title: "Each project card has one status bar on its left edge, red for what waits on you or failed and blue for work, replacing the failed-CI line and the round dot"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0726-Each-Project-Card-Has-A-Status-Bar-On-Its-Left-Edge]]"]
commit: "ab59c11"
pr: ""
impacts: ["desktop/src/renderer/project-health.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]]"]
---

# Each project card has a status bar on its left edge

## Summary

Each card in the Projects panel now has one straight bar on its left edge for the project's status:

- **red** when something waits on you or failed: a held permission prompt, a session waiting for your answer, a turn finished and waiting for your review, a session that stopped with an error, a failed CI run, or failing tests;
- **blue** while a worker, or the session, is at work;
- **no bar** when the project is quiet.

Red wins over blue. The card's tooltip says what the bar means and names every reason, such as "Red: the latest CI run failed; tests are failing".

The bar replaces two marks. One was a red line drawn only for a failed CI run. The other was a round dot coloured by the session's state, which was never explained. Edwin agreed on 2026-10-27 to replace both with one bar. The round dot is gone from the project cards. The permission-prompt rows keep theirs.

The blue is the colour of a running test, not the link blue that outlines the project you have open, so the two cannot be mistaken for each other.

## Verification

- **Tests:** desktop 329 passed. `project-cards.test.mjs` gains a test covering each reason, red winning over blue, every reason named, the held prompt naming its worker and the dot's absence. The two tests of the old red line now test the bar.
- **Mutations:** 11 mutations each failed a test, among them blue winning over red, each reason ignored in turn, only the first reason named, no tooltip, no class, the dot restored, and link blue for the bar.
- **Not looked at live:** the harness serves one project and has no fleet, so the Projects panel was checked through its tests, not on screen.
- **Capability register:** a dated line on `shell.projects.panel`.

---
type: "[[change]]"
id: CHG-20261027-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight
title: "The Projects panel lists the most recently active project first, and a failed CI run's red edge is straight"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0724-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]]"]
commit: "e3f9084"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/project-health.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Projects-Panel-Shows-Each-Projects-Workers-And-Health]]"]
---

# The last active project is first, and the red edge is straight

## Summary

The Projects panel now lists the most recently active project first. A project counts as active when you open it, and when its session last did something while waiting on a reply; the later of the two decides. The project you are in is therefore at the top, and it moves there the moment you open it.

Until now the panel sorted by kind first: a permission prompt or a turn waiting on a reply, then work not pushed, then the rest. That order now only breaks ties. **A trade-off follows:** a project elsewhere that waits on you no longer jumps to the top. Its card still says it waits, and its prompt row is still red.

A failed CI run's red line on the left of a card is now a straight bar with square corners. It used to bend at both ends, because the card has rounded corners and the line was drawn inside them.

## What counts as activity

- **Opening a project** sets its time. Main already recorded this (`markOpened`); the renderer's copy now updates on the spot, so the panel reorders without waiting for a reload.
- **A session waiting on a reply** sets its time from the session's last event.
- **Other cards' times are not activity.** A card for unpushed work has none, and a record card's time is when its digest was computed, so both count only the opening.

## Verification

- **Tests:** desktop 327 passed; pytest 2403 passed, 17 skipped. `project-cards.test.mjs` gains two tests: three projects whose order by kind would be the reverse come out by last activity, and a later turn moves a waiting project to the top; opening a project stamps it, and the red edge's rule squares its left corners.
- **Mutations:** 6 mutations each failed a test: kind sorted first again, oldest first, the session's time ignored, the opening ignored, the opening not recorded, and the curved edge restored.
- **Capability register:** a dated line on `shell.projects.panel`.

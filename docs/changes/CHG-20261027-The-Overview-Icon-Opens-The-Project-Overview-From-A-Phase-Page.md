---
type: "[[change]]"
id: CHG-20261027-The-Overview-Icon-Opens-The-Project-Overview-From-A-Phase-Page
title: "The Overview icon in the top bar opens the project's overview from a phase's page"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0725-The-Overview-Icon-Opens-The-Project-Overview-From-A-Phase-Page]]"]
commit: "60ce940"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Now-In-Detail-Cards-Share-The-Width-And-A-Phases-ID-Opens-Its-Page]]"]
---

# The Overview icon opens the project overview from a phase's page

## Summary

The Overview icon in the top bar now always opens the project's overview. On a phase's page it used to do nothing: the overview remembers the phase you last opened, and the icon reopened that phase, which was the page already on screen.

Edwin asked how to get from a phase's page back to the overview. Three ways lead there now:

- the Overview icon, the first in the top bar;
- the "Overview ▸" crumb above the phase page's title;
- the back arrow.

## Verification

- **Tests:** the desktop suite passed. `phase-list.test.mjs` gains a test that the Overview icon clears the phase before the page is chosen, that the other icons keep it, and that the icons go through the new `openNavMode`.
- **Mutations:** 3 mutations each failed a test: the phase kept, the icons bypassing `openNavMode`, and every icon clearing the phase.
- **Capability register:** a dated line on `shell.pages.overview`.

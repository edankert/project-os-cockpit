---
type: "[[task]]"
id: TASK-0725
aliases: ["TASK-0725"]
title: "The Overview icon in the top bar opens the project's overview from a phase's page, instead of reopening the phase"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'you didn't tell me how I could get to the overview page from the phase page?'"
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The Overview icon opens the project overview from a phase's page

Edwin asked how to get from a phase's page back to the overview. The phase page has an "Overview ▸" crumb above its title, and the back arrow works. The Overview icon in the top bar does not: `setNavMode('overview')` runs `loadWsNav`, which navigates to `~overview/${overviewScope}`, the phase you are already on. On a phase's page the icon does nothing.

## Definition of Done

- [x] On a phase's page, the Overview icon opens the project's overview (`~overview`). *Evidence:* the icons call the new `openNavMode`, which clears `overviewScope` for the Overview icon before `setNavMode`, so `loadWsNav` lands on `~overview`.
- [x] From any other page it also opens the project's overview, so the icon always means the same place. *Evidence:* the scope is cleared on every Overview click; the other icons leave it alone.
- [x] A renderer test for the icon's target from a phase's page. *Evidence:* `phase-list.test.mjs`, "the Overview icon opens the project overview from a phase page"; 3 mutations each failed a test. Desktop suite green.


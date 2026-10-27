---
type: "[[change]]"
id: CHG-20261027-A-Project-Seen-Before-Its-Session-State-Is-Placed-By-Its-Session
title: "A project first seen before its session's state arrives is still placed by when its session last acted"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0736-A-Project-Seen-Before-Its-Session-State-Is-Still-Placed-By-Its-Session]]"]
commit: "b28db31"
pr: ""
impacts: ["desktop/src/renderer/project-health.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-Projects-Are-Ordered-By-Their-Last-Change]]"]
---

# A project seen before its session state is placed by its session

## Summary

A project now takes its place by its session's last action, even when the session's state reaches the cockpit after the project's other facts. Before this, such a project went to the bottom of the Projects panel and stayed there until something else changed in it.

TASK-0735 places a project the first time the cockpit sees it, at the time its session last acted. At start-up the readings arrive one at a time, and git and CI can come before the session's state. The project was then placed as never active, and the state's arrival counted as a fact arriving, not a change. It was found while drawing the panel for Edwin's review of the cards: project-os-cockpit, working, sat below three quiet projects.

## Risk scan

None applies.

## Verification

- `desktop/tests/project-health.test.mjs`: a late session state places the project; an older time never moves one down; a known state moves nothing. 3 mutations each fail it.
- Live harness, fresh storage: the working project is first, the waiting one second.
- Desktop 345 passed.

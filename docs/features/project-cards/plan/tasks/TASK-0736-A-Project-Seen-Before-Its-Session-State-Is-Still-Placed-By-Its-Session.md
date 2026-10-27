---
type: "[[task]]"
id: TASK-0736
aliases: ["TASK-0736"]
title: "A project first seen before its session's state arrives is still placed by when its session last acted"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Found 2026-10-27 while rendering the Projects panel for Edwin's review of the cards: a working project sat last."
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0735-Projects-Are-Ordered-By-Their-Last-Change-Not-By-Being-Opened]]"]
tests: []
---

# A project seen before its session state is still placed by its session

TASK-0735 places a project the first time the cockpit sees it, at the time its session last acted. But the readings arrive one at a time: at start-up a project's git and CI counts can arrive before its session's state. The project was then placed at 0, as if it had never been active. When its state arrived, that counted as a fact arriving, not a change, so a working project stayed at the bottom until something else changed in it. Seen in the live harness: project-os-cockpit, working, sat below three quiet projects.

This is a defect in TASK-0735's own change, fixed here.

## Definition of Done

- [x] When a project's session state becomes known for the first time, its time moves up to when the session last acted, if that is later. *Evidence:* `stampProjectChange` raises `at` to `firstAt` when `state` arrives for the first time. Live harness, fresh storage: project-os-cockpit, working, is first and your-trainer, waiting, second; before, project-os-cockpit was last.
- [x] A state already known, and the same, still moves nothing. *Evidence:* the raise applies only when `state` was not in the previous key; a later time never moves a project down.
- [x] Tests: the late state places the project; a mutation fails it. *Evidence:* `project-health.test.mjs`, "a session state arriving after the other facts places the project by its session"; 3 mutations each fail it. Desktop 345 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261027-A-Project-Seen-Before-Its-Session-State-Is-Placed-By-Its-Session]].

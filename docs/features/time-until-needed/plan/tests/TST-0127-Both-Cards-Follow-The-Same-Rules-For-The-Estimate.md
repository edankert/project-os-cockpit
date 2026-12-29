---
type: "[[test]]"
id: TST-0127
aliases: ["TST-0127"]
title: "Both cards follow the same rules for the estimate"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]"]
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
scope: feature
level: unit
entrypoint: "cd desktop && npm run build && node --test tests/return-estimate.test.mjs tests/free-line.test.mjs tests/worker-cards.test.mjs tests/project-health.test.mjs"
command: "cd desktop && npm run build && node --test tests/return-estimate.test.mjs tests/free-line.test.mjs tests/worker-cards.test.mjs tests/project-health.test.mjs"
last_verified: ""
covers: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
issues: []
tasks: ["[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]", "[[TASK-0851-The-Cards-Lead-With-The-Time-Left-And-Never-Show-A-Time-That-Has-Passed]]", "[[TASK-0852-One-Line-Above-The-Projects-Says-How-Long-You-Are-Free]]", "[[TASK-0855-Both-Cards-Draw-The-Estimate-As-A-Time-Bar-With-A-Soft-End]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# Both cards follow the same rules for the estimate

## Purpose

This test proves when a time shows on the worker card and the project card, what it says, when the cards redraw, and that a new time moves no project and brings back no dismissed card, and the line above the projects (TASK-0852). It also proves where each part of the time bar sits, when there is a bar, and that a moving bar is moved without rebuilding a card (TASK-0855). The cases are in `desktop/tests/return-estimate.test.mjs` and `desktop/tests/free-line.test.mjs`; the command builds the desktop first and also runs the two suites whose cards changed.

## Procedure

- Run `cd desktop && npm run build && node --test tests/return-estimate.test.mjs tests/free-line.test.mjs tests/worker-cards.test.mjs tests/project-health.test.mjs` from the repo root.

## Expected results

- Every case passes. The whole desktop suite had 600 passed and 0 failed on 2026-12-29, with TASK-0855.

## Adequacy (who verifies this test?)

- The implementer removed each hiding, redraw, ordering and dismissal rule one at a time in a copy on 2026-12-29, and a test failed each time.
- For TASK-0855, on 2026-12-29 the implementer broke one rule at a time in place and restored it: the width past the latest time, the move in place, the bar in the redraw key and each card's own bar. A test failed each time.

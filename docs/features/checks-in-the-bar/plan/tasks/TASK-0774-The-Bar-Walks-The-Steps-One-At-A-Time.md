---
type: "[[task]]"
id: TASK-0774
aliases: ["TASK-0774"]
title: "The bar walks a checks card one step at a time, with the step highlighted in the test note"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 6"]
parent: "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]"]
blocks: ["[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]"]
related: []
tests: []
---

# The bar walks a checks card one step at a time, with the step highlighted in the test note

The bar shows one step of a checks card at a time. The step is highlighted in the TST note above, and a number key records its result and moves on.

## Definition of Done
- [ ] The current step is highlighted in the TST note above the bar.
- [ ] Keys 1 to 5 pick pass, partial, fail, blocked and not applicable, and move to the next step. A result is a value picked in a step, not a sixth answer (DES-0018, rule 3).
- [ ] A fail asks for one line before moving on.
- [ ] The last card lists every result and what will be written. Nothing is written before Send.
- [ ] `desktop/tests/bar-checks.test.mjs` covers each line.

## Files it touches
- `desktop/src/renderer/bar-checks.ts` (new), registered through TASK-0761's table.
- `desktop/src/renderer/index.html` (one script tag), `desktop/src/renderer/renderer.css`.
- `desktop/tests/bar-checks.test.mjs` (new).
- `renderer.ts` only through TASK-0761's table.

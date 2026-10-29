---
type: "[[task]]"
id: TASK-0774
aliases: ["TASK-0774"]
title: "The bar walks a checks card one step at a time, with the step highlighted in the test note"
status: done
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
tests: ["[[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger]]"]
---

# The bar walks a checks card one step at a time, with the step highlighted in the test note

The bar shows one step of a checks card at a time. The step is highlighted in the TST note above, and a number key records its result and moves on.

## Definition of Done
- [x] The current step is highlighted in the TST note above the bar. *Evidence:* `noteShown` marks the step's text in the rendered note, and steps with a result are marked with it. Seen in a hidden Electron window over a real sidecar: step 1, then step 2, were marked `checks-mark-current`, a passed step `checks-mark-pass`, a failed one `checks-mark-fail`.
- [x] Keys 1 to 5 pick pass, partial, fail, blocked and not applicable, and move to the next step. A result is a value picked in a step, not a sixth answer. *Evidence:* the card's answers are Send, Decline and Later; `c`, `r` and a stray `d` or `a` do nothing while stepping. Decline is a click so that no key pressed between two results throws the check away.
- [x] A fail asks for one line before moving on. *Evidence:* so do partial, blocked and not applicable, because the ledger refuses any result but a pass without a reason. Enter records the line, Esc cancels; Cmd+Enter in that box does not send an answer.
- [x] The last card lists every result and what will be written. Nothing is written before Send. *Evidence:* the card names the one ledger result, the joined lines, an issue for each failed step and the Decision record line, and says nothing is written until Send. A card with a step lacking a result offers no Send.
- [x] `desktop/tests/bar-checks.test.mjs` covers each line. *Evidence:* 19 tests.
- [x] A test can be started from its own note. *Evidence:* the Verify row of an acceptance test has "Check in the bar"; it files the card, shows it and hands the bar the keyboard. This is not in the original list; FEAT-0175's first acceptance line needs a way to start.

## Files it touches
- `desktop/src/renderer/bar-checks.ts` (new), registered through TASK-0761's table.
- `desktop/src/renderer/index.html` (one script tag), `desktop/src/renderer/renderer.css`.
- `desktop/tests/bar-checks.test.mjs` (new).
- `renderer.ts` only through TASK-0761's table.

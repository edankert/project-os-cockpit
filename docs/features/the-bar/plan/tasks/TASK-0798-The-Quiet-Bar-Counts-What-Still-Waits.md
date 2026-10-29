---
type: "[[task]]"
id: TASK-0798
aliases: ["TASK-0798"]
title: "The quiet bar's count buttons count what still waits: drawn when the overview's rows arrive, and without the rows answered from the bar"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]], agent pre-walk 2026-10-29, step 1", "[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]], agent pre-walk 2026-10-29, steps 10 and 11"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "S"
due: ""
depends: ["[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]", "[[TASK-0791-The-Reviews-Findings-Are-Fixed]]"]
blocks: []
related: ["[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]", "[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]", "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]", "[[CHG-20261029-Z-The-Quiet-Bar-Counts-What-Still-Waits-And-A-Cards-Note-Opens-At-Its-Passage]]"]
tests: []
---

# The quiet bar counts what still waits

An agent walked TST-0114 and TST-0112 in the live harness on 2026-10-29 and saw the quiet bar's count buttons disagree with the overview in two ways.

1. **Missing at start.** The overview listed six rows waiting and offered "Sit through all 6", while the quiet bar said only "Nothing waits on you" with no count buttons. The bar was drawn before the overview's rows arrived, and `refreshObligationBadges` stored the rows in `phaseListItems` without drawing the bar again. The buttons appeared only when a card was filed or answered.
2. **Answered rows still counted.** After DES-0016 and ISS-0323 were answered from the bar, the left pane showed four rows and the bar offered "Sit through all 4", but its buttons still read "Triage 3" and "Accept 2". `barStarts` counted `phaseListItems` whole, while the left pane and the sitting's count leave out the rows answered from the bar (`phaseListVisible`). After the last sitting the quiet line read "Nothing waits on you" beside "Triage 3 / Decide 1 / Accept 2".

A third thing seen on the same walk is not fixed here: the top bar's badges and the left pane's "N waiting on you" are not asked for again after an answer from the bar. Fixing it means fetching the overview after each answer, which settles the rows FEAT-0177 hides and changes what six of its tests rely on. It is reported in TST-0112's pre-walk section for a decision.

## Definition of Done
- [x] The bar is drawn again when the overview's rows change and the bar is quiet.
- [x] The quiet bar's count buttons leave out the rows answered from the bar, as the left pane and "Sit through all N" do.
- [x] Each change has a desktop test that fails without it.

## Files it touches
- `desktop/src/renderer/renderer.ts`: `paintBar`, `refreshObligationBadges`.
- `desktop/tests/overview-queue.test.mjs`; `desktop/tests/answer-bar-wiring.test.mjs` gains a `phaseListVisible` stand-in, since `paintBar` now calls it.

## Result

Built 2026-10-29.

- **Tests.** Two new tests in `overview-queue.test.mjs`. The bar and queue files (`answer-bar`, `answer-bar-wiring`, `overview-queue`, `sitting`, `phase-list`, `top-bar`) run 82 tests, all passing. The whole desktop suite runs 498 tests: 495 pass, and the 3 that fail start a Python sidecar with the system `python3`, which cannot import the package in this worktree; they touch none of this code.
- **Mutations** (undo the fix in the built `renderer.js`, check that a test fails). Counting `phaseListItems` whole fails "the quiet bar's count buttons leave out the rows answered from the bar". Removing the repaint fails "a quiet bar drawn before the overview's rows arrive offers their count buttons once they do". Each fails only its own test.
- **In the harness.** After the fix the quiet bar read "Accept 1 / Triage 3 / Sit through all 4" on load, and "Triage 3 / Sit through all 3" after DES-0016 was accepted from its row.

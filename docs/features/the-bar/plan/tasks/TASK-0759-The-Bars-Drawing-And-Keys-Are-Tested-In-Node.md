---
type: "[[task]]"
id: TASK-0759
aliases: ["TASK-0759"]
title: "The bar's drawing and keys are tested in node"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], FEAT-0172 acceptance"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "S"
due: ""
depends: ["[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]", "[[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px]]"]
blocks: ["[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
related: []
tests: []
---

# The bar's drawing and keys are tested in node

The bar's drawing functions have node tests; its wiring in `renderer.ts` does not yet. `answer-bar.ts` names `tests/answer-bar.test.mjs` as its test, and that file now exists, uncommitted.

## Definition of Done
- [x] `desktop/tests/answer-bar.test.mjs` has six tests on the built `answer-bar.js`: the quiet line, a prompt, a card, picking an option, several questions, and agent text drawn as text.
- [ ] They pass on a fresh build (`npm run build`, then `node --test tests/answer-bar.test.mjs` in `desktop/`), and the count is written here.
- [ ] One more test covers what the pure functions cannot: the bar's keys act only while the bar has focus, and a held prompt is shown before any card. It reads the built `renderer.js`, as `worker-cards.test.mjs` does.
- [ ] Each test fails when the promise it guards is reverted.

## Files it touches
- `desktop/tests/answer-bar.test.mjs`.
- `desktop/src/renderer/answer-bar.ts` only if a test finds a defect.

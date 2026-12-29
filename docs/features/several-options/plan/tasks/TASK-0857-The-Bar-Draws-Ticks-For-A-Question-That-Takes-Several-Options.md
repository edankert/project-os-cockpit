---
type: "[[task]]"
id: TASK-0857
aliases: ["TASK-0857"]
title: "The bar draws ticks for a question that takes several options, by mouse and by keyboard"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]", "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"]
parent: "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
effort: "M"
due: ""
depends: ["[[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One]]"]
blocks: []
related: []
tests: ["[[TST-0132-The-Bar-Ticks-Several-Options-By-Mouse-And-By-Keyboard]]"]
---

# The bar draws ticks for a question that takes several options

A question marked `several` shows a tick box beside each option. Edwin ticks and unticks with the mouse or a digit key, and Accept sends exactly the ticked ones. A question that takes one option looks and works as before.

The answer's shape is in [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]], "The contract". The cases are in its "Edge cases".

## Definition of Done

- [ ] Such a question's options have `role="checkbox"` and `aria-checked` inside a `role="group"`, and a box that visibly shows the tick. Its key hint reads "1–N tick, any number".
- [ ] A click or a digit toggles one option and leaves the others alone. A digit above the number of options does nothing. Space and Enter on a focused option toggle it.
- [ ] Letters, digits, Space and Enter typed in the note box never tick or answer.
- [ ] `barAnswerBody` sends `options` in rising order for such a question and `option` for the others, also when one card has both.
- [ ] Each question keeps its ticks and its note while Edwin moves between the questions of a card.
- [ ] The question list shows a question's ticked labels, shortened to fit, with "+ note" when there is one.
- [ ] Accept is off until every question has a tick or a note. This holds for a one-question card that takes several options. A one-question card that takes one option keeps its Accept as it is.
- [ ] When any ticked option asks for a note, the note box turns amber and the card says a note is owed. Unticking that option clears it. Ticking such an option puts the cursor in the note box, as picking it does today.
- [ ] A repaint, such as the regular poll or a test run in the strip, keeps the ticks, the note, the cursor and the focused option. A test repaints between two ticks and checks that Space still toggles the same option.
- [ ] "What the agent receives" and the sentence shown after sending name every ticked option (`queueSaidText` in `overview-queue.ts`).
- [ ] Later and moving to another card clear the ticks. Decline sends the notes and no ticks.
- [ ] [[TST-0132-The-Bar-Ticks-Several-Options-By-Mouse-And-By-Keyboard|TST-0132]]'s `command:` passes, and the whole desktop suite passes.

## Steps

- [ ] Add `several` to `BarCard` and `BarPart`, and `options` to `BarDraft` and its parts, in `desktop/src/renderer/answer-bar.ts`.
- [ ] Follow every reader of `draft.option` and `parts[k].option`: `barPick`, `barCurrentAnswer`, `barNotesOwed`, `barSetNote`, `barAnswerEnabled`, `barQuestionHtml`, `barAnswerBody`, `barEmptyDraft`.
- [ ] In `desktop/src/renderer/renderer.ts`, change `barPickOption`, `paintBar` (it puts focus back only in the text boxes today) and `barAnswer`.
- [ ] Style the box in `renderer.css` beside `.bar-qopt`. Do not rely on colour alone to show a tick.
- [ ] Add the tests to `answer-bar.test.mjs`, `answer-bar-wiring.test.mjs` and `sitting.test.mjs` in `desktop/tests/`.

## Acceptance checks reopened

- [[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question|TST-0115]]: the same question card. Its questions take one option, so nothing it asserts moves.

## Notes

- The renderer files are plain scripts that share globals, with no bundler. Keep to that.
- An option is a `button`. Space and Enter then press it without extra code, as long as `barOnKey` does not act on them first.

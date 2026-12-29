---
type: "[[task]]"
id: TASK-0856
aliases: ["TASK-0856"]
title: "The card store takes several options for one question, and the note and the message name each one"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]", "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"]
parent: "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
effort: "M"
due: ""
depends: []
blocks: []
related: []
tests: ["[[TST-0131-The-Card-Store-And-Cockpit-Ask-Take-Several-Options]]"]
---

# The card store takes several options for one question

A card can say that a question takes several options, and an answer can carry several. The line in the note, the message to the session and the preview name each one. Nothing changes on screen yet.

The shapes, the refusals and the wording are in [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]], "The contract". The cases are in its "Edge cases".

## Definition of Done

- [ ] `CardStore.file` and `_parts` accept, check and store `several`, on a one-question card and on each entry of `parts`. Every refusal listed in the contract has a test, and a refused card leaves nothing stored.
- [ ] A question that takes several options is counted before `_options` drops anything after the ninth. Ten options give an error that says ten. A one-option question with ten options is stored as today.
- [ ] `CardStore.answer` accepts `options` and stores it sorted, with no number twice. `option` is null beside it. A single `option` for such a question is stored as one entry in `options`.
- [ ] No tick and no text is refused for Accept, on a one-question card and in `parts`, and the message names the question. Decline and Later are not refused.
- [ ] `answer_words` writes the lines in the contract. Tests cover one tick, all ticks, ticks with text, a label with a comma, a label with "(Recommended)", and an option with no description over 120 characters.
- [ ] `preview_text` and `delivery_text` give the same words for the same ticks. A test compares them.
- [ ] The preview route and the answer route in `server.py` pass `options` on. A test answers over HTTP and finds every ticked label in the note's Decision record.
- [ ] A card whose `payload.asked_with` is `AskUserQuestion` and whose title, or a part's title, ends with "(any number may be chosen)" is stored with `several` and without those words. This happens before the title is cut and before the check for a card already filed. Other cards keep such words as text.
- [ ] A `cards.json` written before this task, with open and answered cards of one and several questions, loads, lists and answers as before. The test uses a fixture in the old shape.
- [ ] [[TST-0131-The-Card-Store-And-Cockpit-Ask-Take-Several-Options|TST-0131]]'s `command:` passes for these cases, and the whole Python suite passes.

## Steps

- [ ] Read `file`, `_parts`, `_option`, `_part_answers`, `answer`, `answer_words`, `preview_text` and `delivery_text` in `src/project_os_cockpit/cards.py`.
- [ ] Put the label split in one Python function, with `barSplitOption` in `desktop/src/renderer/answer-bar.ts` as the rule. Test it on the same examples as the bar's test.
- [ ] Follow `option` from `_serve_card_preview` and `_answer_card_locked` in `src/project_os_cockpit/server.py`, and pass `options` beside it.
- [ ] Add the tests to `tests/test_cards.py` and `tests/test_card_delivery.py`.

## Acceptance checks reopened

None. The bar does not send `options` until [[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options|TASK-0857]].

## Notes

- `card_triage.py` reads `answer["option"]`. A triage card never takes several options, so it does not change.
- A failed write to the note puts the card back to open today. Keep that for a line over 2,000 characters (`NOTE_MAX_CHARS` in `note_writes.py`).
- The sidecar does not strip the words from cards already stored.

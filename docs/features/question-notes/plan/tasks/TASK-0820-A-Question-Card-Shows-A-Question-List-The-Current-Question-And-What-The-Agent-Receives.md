---
type: "[[task]]"
id: TASK-0820
aliases: ["TASK-0820"]
title: "A question card shows the list of questions on the left, the current question on the right, and a preview of what the agent will receive"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Edwin 2026-11-20, card b25f0d984cd1: 'then the new layout and the quiet bar'"
  - "The accepted redesign: https://claude.ai/artifact/XJaH2tERgYd2VJGahAkPgd"
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "L"
due: ""
depends: ["[[TASK-0817-Every-Question-On-A-Card-Has-A-Note-Box-And-Picking-An-Option-Stays-On-It]]", "[[TASK-0819-A-Questions-Name-And-Each-Options-Label-And-Description-Reach-The-Bar-Apart]]"]
blocks: []
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
tests: ["[[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question]]"]
---

# A question card shows the question list, the current question, and what the agent receives

The redesign Edwin accepted on 2026-11-20 redraws a card made of questions. This task builds it in the bar.

## Definition of Done

- [x] **The question list, on the left.** Each question is named by its `header`, or by its first words when it has none. The chosen answer shows under it, and a note shows as a mark. The current question is highlighted; a click opens it.
- [x] **The current question, on the right.** Its full text, then each option as its label in bold and its description in muted text, in full. A recommended option carries a "recommended" pill. An option that asks for a note carries an "asks for a note" marker.
- [x] **The note box** from TASK-0817 sits under the options. It turns amber when the chosen option asks for a note. The card says which questions still owe a note.
- [x] **Pictures** in the note the card is about show as thumbnails on the card. A click opens the picture in the note above.
- [x] **The footer**: Previous, Next, Decline, Later, and a primary "Accept · send N answers", where N counts the questions answered.
- [x] **No Change or Reply on a question card.** Both stay on every other card kind: a proposed edit, an item to accept, a check, a design round.
- [x] **The preview**: "What the agent receives", opened with `w` or the footer button, shows the exact text the agent will receive as its next prompt, updated as Edwin answers. The sidecar builds it with `delivery_text` (`preview_text`, `POST /api/cockpit/cards/preview`), so it cannot differ from the message.
- [x] A card filed by an older plugin (string options, no header) draws without errors: names from first words, labels with no description, no pills.
- [x] The card fits at 700 px wide, as FEAT-0172's bar does (TASK-0758).
- [x] Node tests cover each item above, including the older card.
- [x] FEAT-0172's note, which names five answers on every card, says that question cards have three, citing DES-0018's 2026-11-20 revision.

## Steps

- [x] Split the question card's drawing in `answer-bar.ts` into the list and the current question.
- [x] Read `header`, and split each option string (see TASK-0819's Outcome).
- [x] Draw the footer and remove Change and Reply for question cards only.
- [x] Draw the preview.
- [x] Find the pictures in the card's note and draw thumbnails.
- [x] Styles at 1440 px and 700 px; node tests; update FEAT-0172's note.

## Notes

- **This amends DES-0018 D1 for question cards.** Edwin accepted the redesign, which says so; DES-0018's Revisions records it.
- **Where the pictures come from is an assumption.** The redesign shows the pictures of the note the card is about (TASK-0037's two images), not pictures Edwin adds. Read them from the note's embedded images (`![[…]]` and `![](…)`), served by the sidecar.
- **The preview must not drift from the real prompt.** If it is a second implementation in the renderer, a test feeds the same card to both and compares.
- Files: `desktop/src/renderer/answer-bar.ts`, the bar's CSS, the bar's node tests, FEAT-0172's note.

## Outcome (2026-11-20)

**The code is complete and every item above is met; the task stays `doing` until Edwin walks [[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question|TST-0115]].** Since 2026-11-20 the validator refuses a task at `done` whose acceptance check is not settled (`VERIFY-ACCEPTANCE`).

Built as `barQuestionHtml` in `answer-bar.ts`, with its styles in `renderer.css`. Pictures come from `note_pictures` in `cards.py`, added to each listed card by `_card_context` in `server.py` with `note_title`; their address is the sidecar's base URL plus `/docs/…`. A question with no header is listed by its first words (`barFirstWords`), as this note asked; the first build said "Question 1" and was changed before close-out.

The preview is closed until asked for, because the bar is capped at 46% of the window and an always-open box would push the note box out of view. It opens scrolled into view. Drawn in headless Chrome from Man on spacehopper's real card at 1,100 and 760 pixels wide; below 760 the question list becomes a row above the question.

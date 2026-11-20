---
type: "[[task]]"
id: TASK-0817
aliases: ["TASK-0817"]
title: "Every question on a card has a note box under it, and picking an option stays on that question"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Edwin 2026-11-20: 'Build it all, starting with the note box'"
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0820-A-Question-Card-Shows-A-Question-List-The-Current-Question-And-What-The-Agent-Receives]]"]
related: ["[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]"]
tests: ["[[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question]]"]
---

# Every question on a card has a note box, and picking an option stays on it

On a card with several questions, the bar draws no place for Edwin's own words. Picking an option moves straight to the next question (`barPick` in `desktop/src/renderer/answer-bar.ts`), so there is no moment to add one either. This task adds a note box under every question in today's layout. The new layout comes later, in TASK-0820.

## Definition of Done

- [x] On a several-question card, each question shows a note box under its options. What Edwin types stays with that question when he moves to another and back.
- [x] Picking an option selects it and stays on the same question. Next, the down arrow, or a click on another question moves on.
- [x] Typing in a note box does not trigger the bar's single-key answers (a, d, l, digits, s). Esc leaves the box without answering.
- [x] A question answered with only a note, and no option, counts as answered.
- [x] When the card is sent, each note goes as `parts[k].text`, and the agent's prompt shows it beside that question's option. The sidecar already does this; the test proves it end to end.
- [x] A single-question card gets the same note box under its options.
- [x] Node tests in `desktop/` cover: a pick stays on its question; a note survives moving between questions; keys typed in the box are text, not answers; the sent answer carries each part's text.

## Steps

- [x] Add a per-question `text` to the bar's draft (`BarDraft`) and draw a textarea under the options.
- [x] Change `barPick` so it selects without advancing; keep Next and the arrows as the way to move on.
- [x] Stop the key handler from reading keys while focus is in a note box.
- [x] Send each part's text with the answer.
- [x] Node tests; run the desktop suite.

## Notes

- **Change and Reply stay on question cards in this task.** TASK-0820 removes them from question cards, with the new layout. Until then the note box sits in today's layout beside them.
- **The amber state** (a note box that turns amber when the chosen option asks for a note) needs `choices[].asks_note` from TASK-0819, so it is in TASK-0820, not here.
- Files: `desktop/src/renderer/answer-bar.ts`, the bar's CSS, the bar's node tests.

## Outcome (2026-11-20)

**The code is complete and every item above is met; the task stays `doing` until Edwin walks [[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question|TST-0115]].** Since 2026-11-20 the validator refuses a task at `done` whose acceptance check is not settled (`VERIFY-ACCEPTANCE`).

Built in `answer-bar.ts` (`barNoteHtml`, `barSetNote`, `barGoPart`, `barNotesOwed`, `barPick`) and wired in `renderer.ts` (`barPickOption`, `barShowPart`, the note box's keys and focus). A single-question card's note is the answer's `text`; a several-question card's notes are `parts[k].text`. Change and Reply left question cards here rather than in TASK-0820, because the note box replaced them from the first build. The amber box needed no flag from the sidecar: the bar reads the option's own words ("note field" or "note box"). Tests: `desktop/tests/answer-bar.test.mjs` and `answer-bar-wiring.test.mjs`.

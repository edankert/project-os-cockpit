---
type: "[[task]]"
id: TASK-0787
aliases: ["TASK-0787"]
title: "The review's findings are fixed: Later and Decline on a card with several questions, keys on a disabled answer, Later coming back on screen, the highlight's offsets, refiling, kinds, and what a prompt shows"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]], Review, round 1 (two reviewers of 1e379d9, e8c0883 and f8cf278)"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "M"
due: ""
depends: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]", "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]"]
blocks: ["[[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked]]"]
related: ["[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
tests: []
---

# The review's findings are fixed

Two reviewers read FEAT-0172's first three commits from a clean context and found ten things. Seven are defects in code this feature wrote, so they are fixed here (QUALITY.md, "The filing bar"). One is a promise in the scope that the data may not support. Two are notes that need rewording, and two are limits to record. The feature note's Review section has the table.

## Definition of Done
- [x] 1. Later and Decline on a card with several questions are taken without an answer to each question. `CardStore.answer` checks the verb before it asks for the questions' answers. A test covers each verb.
- [x] 2. A key does nothing for an answer the bar draws disabled. One function decides which answers are enabled, and both the drawing and `barOnKey` use it. Tested in `desktop/tests/answer-bar-wiring.test.mjs`.
- [x] 3. A card put away with Later comes back on screen at the next pause and after an hour, without anything else happening. The sidecar publishes `cockpit:card` for each card a Stop makes due, and the bar sets one timer to the earliest time a Later card falls due. A test fails if the pause publishes nothing, one fails if the timer is missing, and one goes through the Stop hook route.
- [x] 4. The last pause is kept in `.cockpit/cards.json` with the cards, so it survives a sidecar restart.
- [x] 5. The passage highlight marks the quoted characters even when the note's text has runs of spaces and newlines. A node test runs the real `barMarkQuote` on such a text.
- [x] 6. The same agent asking the same question again while its card is put away with Later brings the card back. Tested.
- [x] 7. `CardStore.file` loads the card kinds before it checks the kind, so a direct caller can file a kind registered by its module. Tested.
- [x] 8. A permission prompt in the bar shows what the record and the session tracker can say about it: Claude's own one-line reason for the call, when the call has one, and the item the session works on now. What no source carries is said in the feature note.
- [x] 9. FEAT-0172's acceptance criteria 1, 2 and 6 say what was decided, with the earlier wording kept visible. TST-0114 step 6 and step 7 are corrected.
- [x] 10. Two known limits are recorded in the feature note.
- [x] Each fix is broken on purpose and a test fails; then it is restored.
- [x] A change note, and the feature note's Review section with the verdict and the response.

## Files it touches
- `src/project_os_cockpit/cards.py`: `CardStore.file`, `CardStore.answer`, the store's load and save, `next_due`.
- `src/project_os_cockpit/server.py`: the Stop branch of the agent hook route and `_serve_cards`.
- `desktop/src/renderer/answer-bar.ts`: `barCardHtml`, `barPromptHtml`, and new pure helpers for enabled answers, the due timer and the quote's offsets.
- `desktop/src/renderer/renderer.ts`: `refreshBarCards`, `paintBar`, `barMarkQuote`, `barOnKey`.
- `tests/test_cards.py`, `desktop/tests/answer-bar.test.mjs`, `desktop/tests/answer-bar-wiring.test.mjs`.
- `desktop/tests/queue-harness.mjs` (FEAT-0177's harness): it cuts the bar's functions out of `renderer.js` by name, so it now cuts `barScheduleDue` too and declares `lastAgentSnap`.
- The FEAT-0172 note and TST-0114.

## Result

Built 2026-10-29.

- **Tests.** `tests/test_cards.py` has 29 tests, 7 of them new, and passes; so do the 187 tests in the other card, hook and approval files. In the desktop suite, `answer-bar.test.mjs` gains 4 tests and `answer-bar-wiring.test.mjs` 3; the whole desktop suite passes, 464 tests.
- **Mutations** (break the code on purpose, check that a test fails). Python, each on a copy of `src/`: Later and Decline asking for every answer again; a Stop that publishes nothing; a Stop that records no pause, which is the reviewers' `pass`; the last pause not read back after a restart; no `next_due`; refiling that leaves a Later card hidden; `file` checking the kind before loading the kinds. Desktop, each on the built files: a key sending a disabled answer; the drawing ignoring the rule; no timer; an old timer not cleared; a timer that does not fetch; the old `barMarkQuote`; offsets taken from the collapsed text; no line on why; a step taken from another session. All 16 failed their test for the stated reason, and the unmutated files passed.
- **Finding 8.** The step comes from the Now trail in `/api/cockpit/state`, shown only when the prompt's session is the session the trail is about, the call is not an agent's, and the trail names a ticket the session wrote rather than only the focus. The line on why comes from the call's own `description`, which the approval record keeps in `input`. What the agent said before the call is not on the approval record, not in the plugin's offer and not in the tracker; it is in the session's transcript file, which nothing reads for this. The feature note's Known limits says so.

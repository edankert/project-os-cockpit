---
type: "[[task]]"
id: TASK-0756
aliases: ["TASK-0756"]
title: "The sidecar keeps the bar's cards and writes each answer into the card's note"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], rules 2 to 4, D1"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]", "[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]"]
related: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]", "[[REQ-0026-Only-Human-Owned-Transitions]]"]
tests: []
---

# The sidecar keeps the bar's cards and writes each answer into the card's note

The sidecar now holds a list of cards per project, and every answer to a card is written into the card's note. This code was written before the task existed; it is uncommitted. This note records what is built, and the unticked lines are what is left.

## Definition of Done
- [x] `POST /api/cockpit/cards` files a card. A card that names no note the index knows is refused with HTTP 400 and a message saying a note is required.
- [x] A card carries its note, a passage (a quote or a heading), the request, up to nine options, several questions to answer together, an assumption, and `reserved` and `destructive` flags for FEAT-0178.
- [x] Filing the same question twice from the same session about the same note returns the card already open.
- [x] `GET /api/cockpit/cards` lists the cards the bar shows, oldest first. Each says whether its note changed since it was asked.
- [x] `POST /api/cockpit/cards/answer` takes Accept, Change, Reply, Decline or Later, plus an option number. Change and Reply are refused without words.
- [x] Any answer but Later is written into the note as one dated line under "Decision record" (`note_writes.append_decision`), signed by whoever answered (FEAT-0170's `_who`). If the note cannot be written, the card stays open and the route answers 409 with the reason.
- [x] Later puts the card away until the next pause, an hour, or a change to its note, whichever comes first.
- [x] Cards live in `.cockpit/cards.json`, which is gitignored, and survive a sidecar restart.
- [x] An answer goes to the session that asked as a delivery when the tracker sees that session live. Otherwise the card is marked `delivery: waiting`, for TASK-0764 to pick up.
- [x] `tests/test_cards.py` has 13 tests, and they pass.
- [x] The prompt sent to the asking session names who answered. Today `cards.delivery_text` always starts "Edwin answered your card", even when the answer came without the shell's secret and the note records it as an agent's. This is a defect in code this feature changed, so it is fixed here, with a test. **Done:** `delivery_text` names `Edwin` only for a `user:` answer and otherwise the recorded name; `tests/test_cards.py::test_the_message_to_the_session_names_who_answered` (1e379d9).
- [x] Each test fails when the promise it guards is reverted (one mutation per test). **Done 2026-10-29:** 21 mutations, one per test in `tests/test_cards.py`, applied to a copy of `src/` and run with `PYTHONPATH` pointing at it; all 21 failed their test, and the unmutated copy passed all 22 (control). The list is in the session's scratch `mut/run.py`: the note refusal, dedupe, the recorded name both ways, words for Change/Reply, option bounds, Later, the three ways Later comes back, changed-since-asked, parts, persistence, delivery to a live session, waiting for a gone one, the signed-only guard, the loopback guard, the kind fallback, the kind refusal, a kind's check, a failing kind's answer, and the delivered message's name.
- [x] Committed with a change note, and a row for the three routes in `docs/reference/cockpit-capability-register.md` (CLAUDE.md, "A sibling application tracks this cockpit's capability"). **Done:** 1e379d9, [[CHG-20261029-E-What-Waits-On-Edwin-Is-Answered-In-A-Bar-Above-The-Terminal]], register row `shell.agents.cards` and its log line.

## Fixed after merge (2026-10-29)
- `POST /api/cockpit/cards/answer` did not re-read the note it had just written, so the next request saw the note as it was before the answer (the delay [[ISS-0264]] fixed for the other write routes). Found by FEAT-0177's agent. The route now calls `_reindex` on the card's note before it answers; `test_the_next_request_after_an_answer_sees_the_note_it_wrote` fails without it.

## Files it touches
- `src/project_os_cockpit/cards.py` (new): the card store, the five answers, Later, `answer_words`, `delivery_text`.
- `src/project_os_cockpit/server.py`: the three card routes, `after_card_answer`, and `last_pause`, which is set when a session's Stop reaches the sidecar.
- `src/project_os_cockpit/note_writes.py`: `append_decision`.
- `tests/test_cards.py` (new).

## Notes
- This answers FEAT-0172's first open question: a card is stored in `.cockpit/cards.json`, beside the approvals. The note is the record of the answer, not of the question.
- Accept on a card writes a Decision record line and never changes a status. A card that changes a status (FEAT-0174's whole item, TASK-0771) must go through `stamp_transition`, which keeps REQ-0026.
- "The next pause" is any session's Stop in the project, not only the asking session's. That is the reading built; it is simpler and errs towards showing the card again sooner.
- The line written into the note reads "Answered in the bar, asked by <who asked>", then the request and the answer.

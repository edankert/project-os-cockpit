---
type: "[[task]]"
id: TASK-0761
aliases: ["TASK-0761"]
title: "Each card kind plugs into the bar in one place, so a new kind adds a file instead of editing the answer route"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], Planning for parallel builds of FEAT-0174 to FEAT-0176"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "M"
due: ""
depends: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]", "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]", "[[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node]]"]
blocks: ["[[TASK-0769-A-Proposed-Edit-Is-Drawn-In-The-Note-As-A-Tracked-Change]]", "[[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar]]", "[[TASK-0772-A-Design-Rounds-Board-Is-Chosen-And-Its-Comments-Sent-From-The-Bar]]", "[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]", "[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]", "[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]"]
related: []
tests: []
---

# Each card kind plugs into the bar in one place, so a new kind adds a file instead of editing the answer route

FEAT-0174, FEAT-0175 and FEAT-0176 each add a kind of card. Without this task, each kind adds a branch to the same three functions: `_serve_card_answer` in `server.py`, and `barCardHtml` and `barOnKey` in the bar. Three agents would then edit the same lines. This task makes each kind a handler in its own file, registered with one line, before those features start.

## Definition of Done
- [x] On the sidecar, `cards.py` holds a table from a card kind to its handlers: one to check a card when it is filed, and one to act on an answer. `question` is the first entry and keeps today's behaviour: write the Decision record line, then deliver.
- [x] `_serve_card_file` and `_serve_card_answer` in `server.py` call the kind's handlers and hold no code for any one kind.
- [x] In the bar, `answer-bar.ts` holds a table from a kind to its drawing function and its key handler; `question` is the first entry. A kind's drawing can live in its own `desktop/src/renderer/bar-<kind>.ts`, added with one script tag.
- [x] A card of a kind with no entry is drawn and answered as a question.
- [x] `tests/test_cards.py` and `desktop/tests/answer-bar.test.mjs` pass unchanged, plus one test each for the fallback.

## Files it touches
- `src/project_os_cockpit/cards.py`, `src/project_os_cockpit/server.py` (the two card routes), `desktop/src/renderer/answer-bar.ts`, `desktop/src/renderer/renderer.ts` (`paintBar`, `barOnKey`), `tests/test_cards.py`, `desktop/tests/answer-bar.test.mjs`.

## Notes
- The features could be built without this task, one after another. It exists so that FEAT-0174, FEAT-0175 and FEAT-0176 can be built at the same time without editing the same functions.

## Result

Built 2026-10-29. Each kind is found by its file name, so no shared list is edited when a kind is added.

- **Sidecar.** `cards.register_kind(kind, check=, answer=)` is called by a module named `card_<kind>.py` in the package; `cards.handlers(kind)` imports every such module once and returns the kind's pair. `check(raw, FileContext)` may refuse a card or replace its payload. `answer(card, AnswerContext)` acts on an answer; the context carries `record` (the Decision record line), `deliver` (to the asking session, signed answers only), `update` and `who`/`signed`. The question kind is `record` then `deliver`. A kind's `answer` that raises leaves the card open with a 409 that says why. An answer's `payload` is kept on the card for the kind to read. A module named `card_*.py` that is not a kind (FEAT-0177's `card_rows.py`, FEAT-0178's `card_lapse.py`) is imported and registers nothing.
- **Bar.** `barRegisterKind(kind, {body, answers, key, click, answerBody, mounted, noteShown})`, every field optional. `bar-edit.ts`, `bar-checks.ts` and `bar-widget.ts` exist, empty, with their script tags already in `index.html`, so FEAT-0174 to FEAT-0176 each fill one file. `BarDraft.extra` holds a kind's own state and is sent as the answer's `payload` unless the kind builds its own.
- **Tests.** `tests/test_cards.py`: a kind with no module is a question; a misspelt kind is refused; a registered kind's check refuses and rewrites, and its answer replaces record-and-deliver; a failing answer leaves the card open. `desktop/tests/answer-bar.test.mjs`: the same for the bar's drawing and answer body.

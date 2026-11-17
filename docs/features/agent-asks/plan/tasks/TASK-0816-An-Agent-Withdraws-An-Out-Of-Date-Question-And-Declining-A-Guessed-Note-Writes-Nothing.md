---
type: "[[task]]"
id: TASK-0816
aliases: ["TASK-0816"]
title: "An agent withdraws a question of its own that has gone out of date, and declining a question whose note was guessed writes nothing into that note"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-17
updated: 2026-11-17
source:
  - "Edwin 2026-11-17, on ISS-0331: 'do both A and B for ISS-0331'"
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[ISS-0331]]", "[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]", "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# An agent withdraws an out-of-date question, and declining a guessed note writes nothing

ISS-0331 has the occurrence: two questions an agent asked went out of date, the agent could not take them back, and answering them wrote two lines into FEAT-0168, a note they were not about. Edwin chose both fixes (A and B in the issue).

## Definition of Done

- [x] **A.** `cockpit withdraw <card> --reason "<why>"` closes a card the same Claude session asked, and the card leaves the bar. Nothing is written into the card's note.
- [x] **A.** Withdrawing is refused, with a message that says why, for a card another session asked, a card the overview asked for (those are withdrawn by leaving the row, FEAT-0177), a card with no asking session, and a card already answered, lapsed or withdrawn.
- [x] **A.** The plugin's message after it turns a question dialog into a card says how to withdraw it, with the card's ID.
- [x] **B.** Declining a card whose note the plugin guessed (`payload.note_inferred_from`) writes no Decision record line. The card is still answered and the answer still reaches the session.
- [x] **B.** The answer the session receives says the answer was not written into the note, instead of saying it was.
- [x] Accept, Change and Reply on a guessed note still write their line, and Decline on a note the agent named still writes its line: only the one case changes.
- [x] Python and plugin tests cover each line above, and each new test fails when its rule is removed.
- [x] The capability register gains a row for `cockpit withdraw`, and a change note records both changes.

## Steps

- [x] `CardStore.withdraw(card_id, session_id=…, reason=…)` in `cards.py`, beside `finish`.
- [x] `POST /api/cockpit/cards/withdraw` in `server.py`, loopback-guarded like the other card routes; publishes the card so the bar redraws.
- [x] `cockpit withdraw` in `cli.py`, defaulting the session to `$CLAUDE_CODE_SESSION_ID` as `cockpit ask` does.
- [x] The Decision record write in `_answer_card_locked` skips Decline on a guessed note; `delivery_text` words that case.
- [x] `dialogRefusal` in `desktop/plugin/claude-code/hooks/register.ts` names the withdraw command.
- [x] Tests, register row, change note.

## Acceptance checks reopened

- [[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]] — the bar and the next prompt after an agent's question. A withdrawn question now leaves the bar without an answer, and a declined dialog question no longer adds a line to the focus item's note.

## Outcome

Done 2026-11-17; recorded in [[CHG-20261117-An-Agent-Takes-Back-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing]]. `tests/test_card_withdraw.py` has 18 tests. Eleven deliberate breaks of the new rules each made one fail. TST-0108 gains steps 11 and 12 for the two behaviours, to walk after the next cockpit restart. The bar's status-line wording moved into `barAnsweredStatus` so a desktop test could cover it.

## Review findings, 2026-11-17

Two independent reviewers read commit bcb13dc0, this task's work. One approved; the other asked for changes.

- [x] **Medium.** The session that filed an edit card could withdraw it after Edwin had accepted the edit. An accepted edit card stays `open` until the agent makes the edit, and `withdraw` checked only the status, so his acceptance vanished unrecorded. Withdrawing now refuses any card that carries an answer; `test_an_accepted_edit_cannot_be_withdrawn_by_the_agent` fails with the check removed.
- [x] **Low.** `cockpit withdraw`'s help named only question cards; it now says any card this session filed that has no answer yet.
- [x] **Low.** No test withdrew a card the question dialog filed; one does now.
- [x] **Low.** The route chose 404 or 400 by looking up the card ID unshortened, while the store shortens it to 40 characters. Card IDs are 12 characters, so the answer could never differ; the route now asks the store's own error (`NoSuchCard`) instead, which is clearer but changes nothing a user can see.
- [x] **Low.** FEAT-0173 had no `## Verification` section; it now records the full-suite result.
- Not changed: a question-dialog card cannot lapse, because it carries no assumption (`card_lapse.why_not`), so the lapse line cannot reach a guessed note. TST-0108's new steps 11 and 12 wait for Edwin's walk.

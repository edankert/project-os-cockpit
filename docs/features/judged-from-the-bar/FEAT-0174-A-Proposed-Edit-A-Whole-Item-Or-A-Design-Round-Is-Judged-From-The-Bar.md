---
type: "[[feature]]"
id: FEAT-0174
aliases: ["FEAT-0174"]
title: "A proposed edit is drawn in the note as a tracked change, a whole item is accepted or sent back, and a design round's board is chosen, each from the bar"
status: review
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-10-29"
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D5, round 3 scenarios 4, 5 and 8"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "Three kinds of card judge a note rather than answer a question. A proposed edit is drawn in the note above as a tracked change and accepted or declined in the bar; the agent applies an accepted edit. A finished item, such as a feature at review, is accepted or sent back as a whole. A design round's boards are framed above, comments are pinned to a board, and the bar picks one and sends the round back."
requirements: []
tasks:
  - "[[TASK-0769-A-Proposed-Edit-Is-Drawn-In-The-Note-As-A-Tracked-Change]]"
  - "[[TASK-0770-An-Accepted-Edit-Is-Applied-By-The-Agent-And-The-Card-Closes-When-The-Note-Matches]]"
  - "[[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar]]"
  - "[[TASK-0772-A-Design-Rounds-Board-Is-Chosen-And-Its-Comments-Sent-From-The-Bar]]"
  - "[[TASK-0792-The-Reviews-Findings-Are-Fixed]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_round: "2"
review_response: "All eight findings fixed under TASK-0792: an edit that only cuts words now closes, Accept and board choice no longer fail or flip, a deleted note withdraws its waiting edit, criteria 4 and 6 describe what was built, and TST-0109 and a Verification section were extended."
review_response_date: 2026-10-29
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
  - "[[FEAT-0069-Annotate-To-Request]]"
  - "[[FEAT-0148-One-HTML-Viewer]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
---

# A proposed edit, a whole item or a design round is judged from the bar

## Goal

Some requests ask Edwin to judge a note, not to answer a question. This feature gives the bar three such cards: a proposed edit, a whole item, and a design round. In each, the note above shows what is being judged and the bar holds the verdict.

## Scope

- **A proposed edit (D5).** The agent files the edit with its card. The note above draws it as a tracked change: the old text struck, the new text marked. Accept, Change (edit the proposal), or Decline. **The agent applies an accepted edit**; the cockpit does not write the note's text itself.
- **A whole item.** A feature at review, a requirement, or a design is accepted or sent back as a whole. Sending back asks for one line, which goes to the session as its next prompt. Margin cards are not used for this (Edwin's D0 note: margin cards fit wording, not a whole item).
- **A design round.** The design's own HTML page is framed in the centre pane as today (ADR-0042). A click on the board's button in the bar pins a comment to it (Edwin, 2026-10-29). The bar holds the choice of board, the count of comments, and Send, which writes a line under the design's "Revisions" and sends the choice and comments to the agent drawing the next round. No step opens a web browser.

Out of scope: agent widgets (FEAT-0176). The release lifecycle's own page.

## Acceptance

- A card carrying a proposed edit draws the edit in the note above as a tracked change; the note file is unchanged until the agent applies it.
- Accepting the edit sends the agent a prompt to apply it, and the card closes when the note's text matches the proposal.
- Declining writes a Decision record line and leaves the note's text unchanged.
- ~~Accepting a feature at review from the bar makes the same status change and record as the status row.~~ Amended 2026-10-29: accepting a feature at review from the bar records Edwin's review verdict, writes "Accepted at review" under the Decision record, and asks the agent to close the feature out. It does not move the status; `done` stays the agent's behind the verification gate (REQ-0026). Edwin, 2026-10-29: "record verdict and have agent close".
- Sending an item back asks for one line and delivers it to the session.
- ~~In a design round, a click on a board pins a numbered comment; Send writes one line under the design's "Revisions" and sends the chosen board and every comment, with its board, to the agent.~~ Amended 2026-10-29: in a design round, a comment is pinned from the board's Comment button in the bar, numbered, and the board's own button chooses it; commenting never changes the chosen board. A click inside the framed page pins nothing until ADR-0046 is accepted. Send writes one line under the design's "Revisions" and sends the chosen board and every comment, with its board, to the agent.

## Findings

- FEAT-0069 already turns a pin on a design into a review-queue entry with an anchor. The design round's pins can reuse it.
- The design desk's "Request changes" is always refused today, because it sends fields the review endpoint does not accept (DES-0018, "Out of scope"). That defect is fixed on its own, not here.
- Round 3's page draws these in scenarios 4, 5 and 8.

## Open questions

- How does the agent learn that an edit was accepted if its session has ended? FEAT-0173's "next session" rule probably covers it. The card keeps the prompt with its delivery waiting; FEAT-0173's TASK-0764 sends it, provided it sends `cards.delivery_text(card)`.
- How is a tracked change drawn when the passage moved after the card was filed? TASK-0769 assumes: the card says so and draws nothing. Built that way.
- **What does accepting a feature at review do? (Edwin)** The acceptance line above says it makes "the same status change and record as the status row", and round 3's scenario 5 writes "review → done". The status row offers no move for a feature, and [[REQ-0026-Only-Human-Owned-Transitions|REQ-0026]] keeps `done` for the agent's close-out behind the verification gate. Readings: (a) Accept records Edwin's review verdict and asks the agent to close the feature out; (b) the cockpit gains a human move from `review` to `done`, which needs REQ-0026 amended. Recommendation: (a). **Built as (a), as an assumption until Edwin answers** (2026-10-29): Accept writes Edwin's `approved` review verdict, keeps another reviewer's verdict if one is there, and asks the agent to close out; no status moves. **Answered by Edwin, 2026-10-29:** "record verdict and have agent close". That is reading (a), as built: Accept records his review verdict and the agent closes the feature out; REQ-0026 is unchanged.

- **Where does a click on a board land?** The round's page is framed with no same-origin flag, so a click inside it cannot reach the cockpit. Built as: a comment is pinned from the board's button in the bar. A click in the page waits for FEAT-0176's ADR (ADR-0046) on messages from a frame. **Settled 2026-10-29:** Edwin chose the board's button in the bar (card 0eaa6b9b0453, under TASK-0772's Decision record). ADR-0046 accepts messages only from the bar's widget frame, so a click in the framed round is not planned.
- **Defer on an issue at triage** is one of the card's own options, not Later. Edwin confirmed this on 2026-10-29: "keep defer".

## Tasks

TASK-0769 to TASK-0772; the order is in `plan/PLAN.md`.

## Review

Two reviewers read commit ef88663 from clean context on 2026-10-29. Verdict: changes requested. Every finding is fixed under [[TASK-0792-The-Reviews-Findings-Are-Fixed]].

| # | Claim | Verdict | What was done |
|---|---|---|---|
| 1 | An accepted edit that only cuts words never closes its card: the new text is already inside the old, so its count never rises. | Confirmed | `applied` now also uses `old_seen`, recorded at filing (cards filed without it count as 1). A cut edit closes once the old text is gone and the new text is still there. Tests for the cut, the dropped full stop, the added words, a reword, a deletion and an old card. |
| 2 | An item with only its own moves offers Accept with nothing picked, and the server refuses it. | Confirmed | The bar offers no Accept until a move is picked, and says so in the card. |
| 3 | Commenting on a board also chooses it, and pressing the chosen number un-chooses it, so Send refused in the other order. | Confirmed | Each board has its own button (chooses) and a Comment button (pins). Commenting leaves the choice alone, and the chosen number keeps it chosen. |
| 4 | A deleted note never reaches a waiting edit, so its card waits for ever. | Confirmed | The sidecar passes deletions to the cards on that note. A card whose note is still unreadable is withdrawn with state `note-gone`; a note saved by delete-and-rename, readable again, is unaffected. |
| 5 | Criteria 4 and 6 describe what was not built. | Confirmed | Both are struck and replaced, with the reason. |
| 6 | TST-0109 misses the cut-words case, step 4 says the wrong button is named Defer, and step 6 only works in one order. | Confirmed | A step 7 for a cut edit; step 4 says Accept is relabelled Defer; step 6 works in either order. TST-0109 is not marked: that is Edwin's walk. |
| 7 | No list of the tests that guard each criterion. | Confirmed | The Verification section below. |
| 8 | An `accept` card on a design was not checked. | Checked, no defect | A design at `proposed` offers Accept (to `accepted`) and Decline (to `cancelled`), and Accept moves it and writes the record. At any other status the card is refused with the reason. Two tests added. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All eight findings are fixed. Turning off the cut-words branch failed 4 tests, and restoring the skip for deleted notes failed the note-gone test. Criteria 4 and 6, TST-0109 and the Verification table were read and match what is built.

Noticed, not findings: an editor that saves by deleting and rewriting can still withdraw a waiting edit if the sidecar reads in that moment; the Verification section miscounts `test_card_edit.py` (38, not 25); the last design test accepts any error status. These are fixed in TASK-0795.

## Verification

Run on 2026-10-29 after the second review's fixes (TASK-0795): `tests/test_card_edit.py`, `tests/test_card_item.py` and `tests/test_card_design.py` 64 passed (39, 16 and 9 tests, parametrized cases counted); the desktop suite 495 passed. TST-0109 is Edwin's walk and is not marked.

| Criterion | Automated tests |
|---|---|
| 1. An edit is drawn as a tracked change; the file is unchanged | `test_an_edit_card_carries_the_old_and_the_new_text`, `test_the_card_says_when_the_old_text_is_gone_and_again_when_it_is_back` (`tests/test_card_edit.py`); the drawing in `desktop/tests/bar-edit.test.mjs` (11 tests) |
| 2. Accept sends a prompt; the card closes when the note matches | `test_accept_asks_the_session_to_apply_it_and_writes_nothing`, `test_an_accepted_edit_waits_until_the_note_holds_the_new_text`, `test_an_accepted_deletion_closes_when_the_old_text_is_gone`, `test_an_accepted_edit_that_only_cuts_words_closes_the_card` (2 cases), `test_a_cut_edit_does_not_close_while_the_old_text_is_still_there`, `test_applied_for_each_shape_of_edit` (13 cases), `test_a_waiting_edit_whose_note_is_deleted_is_withdrawn_and_says_why`, `test_a_note_deleted_and_written_again_by_an_editor_keeps_its_waiting_edit` |
| 3. Decline writes a record and leaves the text | `test_decline_writes_a_decision_record_line_and_leaves_the_text` |
| 4. A feature at review: verdict recorded, agent asked to close out | `test_accepting_a_feature_at_review_records_the_verdict_and_asks_for_close_out`, `test_accepting_a_feature_keeps_another_reviewers_verdict`, `test_a_feature_at_review_is_not_declined` (`tests/test_card_item.py`); the accept cards on a design: `test_an_accept_card_on_a_proposed_design_offers_accept_and_decline_and_accepts`, `test_an_accept_card_on_a_design_at_another_status_is_refused_with_the_reason` |
| 5. Sending an item back asks for one line and delivers it | `test_change_sends_the_item_back_with_one_line`; `test_change_sends_edwins_words_as_a_revised_proposal` |
| 6. A design round: comments pinned, Send writes one Revisions line | `tests/test_card_design.py` (9 tests); `desktop/tests/bar-design.test.mjs` (the choose and Comment buttons, either order, no Accept without a pick) |

## Decision record

> [!note] Accepted at review — 2026-10-29 (user:edwin)
> Answered in the bar, asked by agent:claude: Accept FEAT-0174 at review: A proposed edit is drawn in the note as a tracked change, a whole item is accepted or sent back, and a design round's board is chosen, each from the bar

---
type: "[[feature]]"
id: FEAT-0177
aliases: ["FEAT-0177"]
title: "Selecting an overview row puts its item in the bar, answering returns to the list with the next row selected, and a sitting steps through the list with the side panes hidden"
status: review
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-10-29"
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D10, round 3 scenarios 9 and 10"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "The overview's list of what waits on Edwin is the queue: selecting a row puts that item in the bar with its note above. Once answered he is back on the list, the answered row gone and the next selected; Esc goes back without answering. A sitting steps through the whole list with the side panes hidden, one item at a time, and a blocking permission prompt still reaches him."
requirements: []
tasks:
  - "[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]"
  - "[[TASK-0780-An-Overview-Row-Opens-In-The-Bar-And-Answering-Returns-To-The-List]]"
  - "[[TASK-0781-A-Sitting-Steps-Through-The-Queue-With-The-Side-Panes-Hidden]]"
  - "[[TASK-0791-The-Reviews-Findings-Are-Fixed]]"
  - "[[TASK-0805-The-Counts-Follow-An-Answer-From-The-Bar]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_round: "2"
review_response: "All eight findings were checked at main 9a4fe71 and fixed under TASK-0791: answered rows are kept per project and come back when the sidecar still lists them, a row goes only when the answer decided it, a badge's Needs you list and the quiet bar's count buttons open items the same way, a row's card left unanswered is withdrawn, a triage option out of range is refused, a row card's answer goes to no session, and a return steps through counted rows only."
review_response_date: 2026-10-29
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
---

# The overview is the queue, and a sitting steps through it

## Goal

The overview's rows of what waits on Edwin are the queue. Selecting a row puts its item in the bar, and answering returns him to the list (D10). A sitting is the bar stepping through that list on its own, with the side panes hidden.

## Scope

- **The overview is the queue.** The left pane already lists what waits on Edwin by phase (FEAT-0165). Selecting a row opens the item's note and puts its card in the bar. There is no separate "Waiting on you" page.
- **Return to where you were (D10).**
  - Opened from a list (an overview row, a project card, a badge): once answered, back on that list, the answered row gone, the next row selected, and the bar says what was sent ("Done: FEAT-0021 is done.").
  - An item with several parts (a group of questions, a list of checks, a design round, a sitting) returns only after the last part is sent.
  - Esc goes back without answering; the item stays in the list.
  - An item that came to Edwin where he already was keeps him there.
  - A permission prompt answered from its project card never moves him.
  - While an item is open from a list, the bar's first line says where he came from and that Esc goes back.
- **A sitting.** Started from the quiet bar or the overview. The side panes hide, and the bar steps through the queue one item at a time. Triage happens here, one issue at a time, with the options the server allows for an issue at `triage`. Esc ends the sitting. A blocking permission prompt still reaches Edwin during it.

Out of scope: retiring or merging views (D7). Notifications with buttons and a "next decision" key are round 2's layers, not part of round 3.

## Acceptance

- Selecting an overview row opens its note and puts its card in the bar.
- Answering it returns to the overview with that row gone and the next row selected, and the bar names what was sent.
- Esc returns to the overview without answering, and the row is still there.
- A three-question group returns only after the third answer is sent.
- A sitting hides the side panes and shows one item at a time until the queue is empty or Esc is pressed; then the panes return.
- During a sitting, a permission prompt from any project still appears and can be answered.

## Findings

- FEAT-0165 and FEAT-0168 drew the rows under each phase on the overview's left pane.
- Round 3's page draws the queue in scenario 9 and a sitting in scenario 10; D10 was checked there by key.

## Open questions

- Does a sitting cover every project or only the open one? Round 3 draws the open project.

## Which rows an answer decides

A row leaves the overview only when the answer decided it. After an answer the window asks the sidecar for the overview again. A row it still lists stays, and the bar says "Recorded: <ID>, <answer>. It still waits on you." This is how each kind of row behaves at main 9a4fe71, since FEAT-0174's `card_item.py` and FEAT-0175's `card_checks.py` landed.

- **A requirement at draft or proposed, an ADR or decision at proposed, a design at proposed.** Accept and Decline make the status row's move (`card_item.py`), so the row goes. Checked through the routes for a requirement and a design (`tests/test_card_rows.py`).
- **An issue at triage.** Each option is one of the server's moves (`card_triage.py`): Accept as a severity, Defer, Decline. The row goes.
- **A feature at review.** Accept records Edwin's review verdict and asks the agent to close the feature out; no status moves, so the row stays and the bar says it still waits. A feature at any other status has no human move, so its row gets the Later-only card.
- **A test to walk.** Send records the results as the release test page does (`card_checks.py`). Whether the row goes depends on the results; the window asks the sidecar.
- **Change and Reply, on any card.** Written into the note and sent back; nothing moves, so the row stays.
- **A standing document, a release gate, an agent's request in the review ledger.** The Later-only card: the bar cannot answer them.

## Where an item is opened from (D10)

D10 names three lists an item can be opened from: an overview row, a project card and a badge. At main 9a4fe71:

- **An overview row** opens in the bar, and answering returns to the overview.
- **A badge** sits on a view's button and opens that view's page. The page's left pane starts with a Needs you list, the rows the badge counts. A row there now opens in the bar the same way, the bar's first line says "From Needs you on Issues" (or the view's name), and answering returns to that page with the next row selected. The quiet bar's count buttons, such as "Approve 3", are counts too: one opens its first item in the bar, and the first line names the button.
- **A project card** opens nothing that waits on Edwin. Its parts open the overview, the terminal, History, the Tests page, a session's page, or a worker's note in the right pane. A permission prompt in a card is answered where it is and never moves him. So nothing on a project card goes through the open-and-return path.

## Tasks

TASK-0779 to TASK-0781 are done; the order is in `plan/PLAN.md`. TASK-0781 assumes the open project only. [[TASK-0791-The-Reviews-Findings-Are-Fixed|TASK-0791]] fixes the round-one review's findings. [[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It|TST-0112]] walks the six acceptance lines, and Edwin has not walked it yet.

## Review

Round one, 2026-10-29: two reviewers read commit 87ad359 from a clean context. One read it before FEAT-0174 (`card_item.py`, ef88663) was merged, so each finding was checked again at main 9a4fe71. Verdict: changes requested. Every finding is fixed under TASK-0791, and each fix was broken on purpose to show a test fails.

| # | Claim | Verdict at 9a4fe71 | What was done |
|---|---|---|---|
| 1 | An answered row is hidden in every project, because the window keeps bare IDs and fleet repos share them. It also stays hidden after the sidecar shows the answer did not decide it. | Confirmed. | The answered rows are kept per project. Each carries the number of the answer that hid it, and the next overview payload fetched after that answer settles it: a row the sidecar still lists comes back. Desktop tests for both. |
| 2 | "Answering returns with that row gone" is false for accept-kind rows: the answer was only recorded. | Partly fixed by FEAT-0174 before this round: Accept on a requirement or design now moves its status and the row goes. Still true for a feature at review, and for Change and Reply. | The window asks the sidecar after an answer. A row still listed stays, and the bar says "Recorded: … It still waits on you."; a sitting does not count it as decided. "Which rows an answer decides" above lists each type. Python tests through `/api/cockpit/cards/row` and `/api/cockpit/cards/answer`; desktop tests. |
| 3 | Only the overview row is built; D10 also names a project card and a badge, and the first line always says "the overview". | Confirmed. | A view's Needs you list (what its badge counts) and the quiet bar's count buttons open items through the same path and name themselves in the first line. The project card opens nothing that waits on Edwin; "Where an item is opened from" above says so. Desktop tests. |
| 4 | A row's card left with Esc stays open in the card store, and `GET /api/cockpit/cards` keeps serving it to Deck. | Confirmed. Filing the same row again already returned the same open card, so it was one stray card per row, not a pile. | Esc, Later, opening another row and starting a sitting each withdraw the row's card through the new `POST /api/cockpit/cards/row/withdraw`, which writes nothing into the note and refuses an agent's card. Python and desktop tests. |
| 5 | `card_triage._move` indexes the moves without a range check, so an option out of range is a server error. | Confirmed in `_move`. Through the answer route the store's own option check refused it first, because a triage card's options are its moves; `_move` itself had no guard. | `_move` refuses an option that is not a number or not one of the moves, with a message. Python test. |
| 6 | A row's card has no session, so its answer waits and FEAT-0173's `deliver_waiting_answers` could hand it to the next session as "an earlier session's card". | Confirmed: the answer's delivery was `waiting`, and a new session was given it. | `CardStore.deliveries` leaves out cards the overview asked for, so no session is given one. `server.py`'s delivery code is unchanged. Python tests. |
| 7 | Later selects the next row even when it rests under a planned phase, while the sitting counts only counted rows. | Confirmed. | A return steps through the counted rows, as "Sit through all N" counts them, plus the opened row if it was resting. The old test expected REQ-0032, a resting row; it now expects the row to stay selected. |
| 8 | TST-0112 has never been walked. | Confirmed; it is Edwin's walk. | Not marked. TST-0112 has a Verification section listing the automated tests behind each line. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All eight findings are fixed; TST-0112 stays Edwin's walk. Breaking the row-card filter in `CardStore.deliveries` failed 2 tests, and breaking the clearing of a hidden row failed the test that a row the sidecar still lists comes back.

The check that a recorded-only answer leaves the row listed trusts that `/api/cockpit/obligations` already reflects the answer (ISS-0264); this was not verified.

## Decision record

> [!note] Accepted at review — 2026-10-29 (user:edwin)
> Answered in the bar, asked by agent:claude: Accept FEAT-0177 at review: Selecting an overview row puts its item in the bar, answering returns to the list with the next row selected, and a sitting steps through the list with the side panes hidden

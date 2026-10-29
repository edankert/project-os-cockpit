---
type: "[[feature]]"
id: FEAT-0174
aliases: ["FEAT-0174"]
title: "A proposed edit is drawn in the note as a tracked change, a whole item is accepted or sent back, and a design round's board is chosen, each from the bar"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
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
release: ""
acceptance_exception: ""
acceptance: "[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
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
- **A design round.** The design's own HTML page is framed in the centre pane as today (ADR-0042). A click on a board pins a comment to it. The bar holds the choice of board, the count of comments, and Send, which writes a line under the design's "Revisions" and sends the choice and comments to the agent drawing the next round. No step opens a web browser.

Out of scope: agent widgets (FEAT-0176). The release lifecycle's own page.

## Acceptance

- A card carrying a proposed edit draws the edit in the note above as a tracked change; the note file is unchanged until the agent applies it.
- Accepting the edit sends the agent a prompt to apply it, and the card closes when the note's text matches the proposal.
- Declining writes a Decision record line and leaves the note's text unchanged.
- Accepting a feature at review from the bar makes the same status change and record as the status row.
- Sending an item back asks for one line and delivers it to the session.
- In a design round, a click on a board pins a numbered comment; Send writes one line under the design's "Revisions" and sends the chosen board and every comment, with its board, to the agent.

## Findings

- FEAT-0069 already turns a pin on a design into a review-queue entry with an anchor. The design round's pins can reuse it.
- The design desk's "Request changes" is always refused today, because it sends fields the review endpoint does not accept (DES-0018, "Out of scope"). That defect is fixed on its own, not here.
- Round 3's page draws these in scenarios 4, 5 and 8.

## Open questions

- How does the agent learn that an edit was accepted if its session has ended? FEAT-0173's "next session" rule probably covers it. The card keeps the prompt with its delivery waiting; FEAT-0173's TASK-0764 sends it, provided it sends `cards.delivery_text(card)`.
- How is a tracked change drawn when the passage moved after the card was filed? TASK-0769 assumes: the card says so and draws nothing. Built that way.
- **What does accepting a feature at review do? (Edwin)** The acceptance line above says it makes "the same status change and record as the status row", and round 3's scenario 5 writes "review → done". The status row offers no move for a feature, and [[REQ-0026-Only-Human-Owned-Transitions|REQ-0026]] keeps `done` for the agent's close-out behind the verification gate. Readings: (a) Accept records Edwin's review verdict and asks the agent to close the feature out; (b) the cockpit gains a human move from `review` to `done`, which needs REQ-0026 amended. Recommendation: (a). **Built as (a), as an assumption until Edwin answers** (2026-10-29): Accept writes Edwin's `approved` review verdict, keeps another reviewer's verdict if one is there, and asks the agent to close out; no status moves. **Answered by Edwin, 2026-10-29:** "record verdict and have agent close". That is reading (a), as built: Accept records his review verdict and the agent closes the feature out; REQ-0026 is unchanged.

- **Where does a click on a board land?** The round's page is framed with no same-origin flag, so a click inside it cannot reach the cockpit. Built as: a comment is pinned from the board's button in the bar. A click in the page waits for FEAT-0176's ADR (ADR-0046) on messages from a frame.
- **Defer on an issue at triage** is one of the card's own options, not Later. Edwin confirmed this on 2026-10-29: "keep defer".

## Tasks

TASK-0769 to TASK-0772; the order is in `plan/PLAN.md`.

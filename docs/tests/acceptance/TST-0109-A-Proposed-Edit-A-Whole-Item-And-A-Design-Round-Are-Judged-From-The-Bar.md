---
type: "[[test]]"
id: TST-0109
aliases: ["TST-0109"]
title: "A proposed edit, a whole item and a design round are judged from the bar"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "The bar above the terminal, with a test requirement, a test issue at triage, a test feature at review and a test design open above it"
command: ""
last_verified: ""
covers: ["[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"]
issues: []
tasks: ["[[TASK-0769-A-Proposed-Edit-Is-Drawn-In-The-Note-As-A-Tracked-Change]]", "[[TASK-0770-An-Accepted-Edit-Is-Applied-By-The-Agent-And-The-Card-Closes-When-The-Note-Matches]]", "[[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar]]", "[[TASK-0772-A-Design-Rounds-Board-Is-Chosen-And-Its-Comments-Sent-From-The-Bar]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[REQ-0026-Only-Human-Owned-Transitions]]"]
area: ""
after: []
tags: [test, acceptance, bar, cards]
---

# A proposed edit, a whole item and a design round are judged from the bar

## Purpose

Confirms FEAT-0174's six acceptance lines in the cockpit window. Three kinds of card ask Edwin to judge a note rather than answer a question, and each is answered from the bar above the terminal.

## Setup

- The cockpit app restarted on a build with FEAT-0174.
- Test notes in a scratch project, or in this one and removed afterwards:
  - a requirement whose text contains a sentence to reword;
  - an issue at `triage`, and a second requirement at `proposed`;
  - a feature at `review` with an empty `review_verdict`;
  - a design with a `## Revisions` heading and an HTML page beside it showing three boards.
- A Claude session in a cockpit terminal, so the cards have a session that asked. Each card below is filed from that terminal with `curl -X POST "$COCKPIT_URL/api/cockpit/cards" -H 'Content-Type: application/json' -d '…'` and the session's ID as `session_id`.

## Steps

1. **A proposed edit is drawn.** File `{"note": "<REQ>", "kind": "edit", "title": "Reword it", "payload": {"old": "<a sentence in the note>", "new": "<the reworded sentence>"}}`. Press ⌘J.
2. **Accept sends it to the agent.** Press `a`. Read the terminal. Then let the agent apply the edit, or make it yourself in an editor.
3. **Decline writes a record and leaves the text.** File a second edit on the same note and press `d`.
4. **A whole item is accepted from the bar.** File `{"note": "<ISS at triage>", "kind": "accept", "title": "Triage it"}` and press `a`. Then accept the second requirement from its status row, for comparison, and file and accept an `accept` card for the feature at review.
5. **An item is sent back.** File an `accept` card for the requirement, press `c`, type one line and press ⌘⏎.
6. **A design round.** File `{"note": "<DES>", "kind": "design", "title": "Round 2", "payload": {"boards": ["A", "B", "C"]}}`. Each board has its own button, which chooses it, and a Comment button, which pins a comment to it. Do these in either order, and the result is the same: press `2` (or click board B's own button) so B is chosen; click board B's Comment button, type a comment, press Enter; click board A's Comment button, comment, Enter. Pressing `2` again keeps B chosen. Then press `a` (Send).
7. **An edit that only cuts words.** File an edit whose new text is part of the old, such as old "<a sentence>" and new "<the same sentence without its last clause>". Press `a`, then let the agent apply it.

## Expect

- Step 1: the note opens above the bar. The old sentence is struck through and the new one is marked after it. The bar says "Drawn in the note above as a tracked change" and offers Accept, Change, Decline and Later. `git diff` on the note shows nothing.
- Step 2: the terminal receives a prompt naming the note, the old text and the new text, and saying the cockpit has not changed the note. The bar says "Accepted, waiting for the edit" and offers only Later; pressing `a` or `d` does nothing. Once the note holds the new text, the card leaves the bar. The cockpit itself wrote nothing into the note.
- Step 3: the note gains a Decision record line "Declined a proposed edit", quoting the old and new text. The sentence is unchanged.
- Step 4: the issue is `open`, with a Decision record line headed "Accept — <date> (user:<you>)". The requirement accepted from its status row has the same heading for its move. The feature at review keeps its status, gains `review_verdict: "approved"` under your name and a line "Accepted at review", and the terminal is asked to close it out. An issue card also offers Defer as its own option (`1`); once Defer is picked, the Accept button is relabelled "Defer", and `a` defers the issue.
- Step 5: the bar asks for words before it sends. The requirement keeps its status, gains a Decision record line with your line, and the terminal receives it.
- Step 6: the round's page is framed in the centre pane; no web browser opens. Each Comment button opens a comment box for that board without changing the chosen board, and each Enter adds a numbered comment listed under its board. The bar reads "Board B chosen · 2 comments" whichever order you did it in. After Send, the design gains exactly one line under "Revisions" naming board B and two comments, and the terminal receives the chosen board and both comments, each with its board.
- Step 7: the bar says "Accepted, waiting for the edit"; once the note holds the shortened text and the old clause is gone, the card leaves the bar. It does not wait for ever.

## Not this check

- A click inside the framed page itself pins nothing yet. The frame is sandboxed, and the message from a frame to the cockpit window is FEAT-0176's ADR (ADR-0046). Step 6 pins from the board's Comment button in the bar.
- An answer reaching the next session when the one that asked has ended: FEAT-0173's check.

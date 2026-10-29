---
type: "[[feature]]"
id: FEAT-0172
aliases: ["FEAT-0172"]
title: "The bar above the terminal is a card that grows, names the note and passage each request is about, and takes the five answers; a permission prompt is in both the bar and its project card"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Approach' rules 1 to 3, round 3, D1, D3 and D6"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "Everything that waits on Edwin in the open project arrives in one bar between the note and the terminal, one card at a time. Each card names a note and a passage, the note above scrolls there and highlights it, and the card takes Accept, Change, Reply, Decline or Later plus its own options. A permission prompt for the open project is in the bar and in its project card from one approval record, so answering either clears both."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
  - "[[FEAT-0060-Transitions-And-Ticks-On-The-Note]]"
  - "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
  - "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
---

# The bar above the terminal is where you answer

## Goal

The bar above the terminal is the one place Edwin answers what waits on him in the open project. It is a card that grows (D6, option B): one quiet line when nothing waits, and a card with the request, its options and the five answers when something does. The note the card names is open above it with the passage highlighted.

## Scope

- **The bar and its card store.** One list of waiting cards per project, served by the sidecar. Each card names its note, the passage (a quote or a heading), who asked, and what answers it takes. A card that names no note is refused; on its own that would have prevented the 2026-10-29 incident.
- **The five answers (D1).** Accept, Change, Reply, Decline and Later, plus the options a card offers. Later puts the card away until the next pause, for an hour, or until the note changes; it is not a no.
- **The note as context.** Opening a card opens its note in the centre pane, scrolls to the passage and highlights it. "Changed since asked" shows an edit made after the card was filed.
- **Permission prompts in both places.** The open project's prompt is at the front of the bar, with the command in full, what the agent said just before, and the step it is doing. Every project's prompt stays in its project card (TASK-0739). Both read one approval record, so answering in either clears both.
- **The status row and the review desk stay (D3).** Their verbs are renamed to the five answers (D1), and they write the same record as the bar.
- **The quiet bar** offers what Edwin can start: a triage round, a decision, a walk, with the same counts as the left pane's rows, and "Ask the agent…".

Out of scope: an agent filing cards (FEAT-0173), the other card kinds (FEAT-0174 to FEAT-0176), the queue and sittings (FEAT-0177).

## Acceptance

- With nothing waiting, the bar is one line no taller than today's empty space above the terminal.
- A card filed with a note and a quote opens the note above the bar scrolled to that quote, with the quote highlighted.
- A card filed with no note is refused by the sidecar with a message saying a note is required.
- Each card offers exactly Accept, Change, Reply, Decline and Later, plus any options it carries; a key answers each.
- A permission prompt raised in the open project appears in the bar and in its project card; answering in either removes it from both within a second.
- The status row and the review desk use the same five words and write the same record as the bar.
- Later hides a card and brings it back at the next pause, after an hour, or when its note changes, whichever comes first.

## Findings

- The space above the terminal has been empty since [[TASK-0703]] removed the band (DES-0017).
- The approval record and its route exist (FEAT-0159). TASK-0739 put each prompt in its project card.
- The status row offers the server's legal moves (FEAT-0059, FEAT-0060), and a decision's options are parsed by FEAT-0097. Both are inputs to a card, not things to rebuild.
- Round 3's page draws the bar in scenarios 1 and 3: `docs/designs/DES-0018-round-3-one-bar.html`.

## Open questions

- Where is a card stored: in the sidecar's memory, in a ledger file under the project, or in the note itself? It must survive a sidecar restart, and the note is the record of the answer, not of the question.
- How does the bar fit beside the terminal at 700 px high, where round 3 was checked?

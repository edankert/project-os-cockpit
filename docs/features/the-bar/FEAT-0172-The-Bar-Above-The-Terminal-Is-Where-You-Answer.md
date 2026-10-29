---
type: "[[feature]]"
id: FEAT-0172
aliases: ["FEAT-0172"]
title: "The bar above the terminal is a card that grows, names the note and passage each request is about, and takes the five answers; a permission prompt is in both the bar and its project card"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Approach' rules 1 to 3, round 3, D1, D3 and D6"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "Everything that waits on Edwin in the open project arrives in one bar between the note and the terminal, one card at a time. Each card names a note and a passage, the note above scrolls there and highlights it, and the card takes Accept, Change, Reply, Decline or Later plus its own options. A permission prompt for the open project is in the bar and in its project card from one approval record, so answering either clears both."
requirements: []
tasks:
  - "[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]"
  - "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]"
  - "[[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px]]"
  - "[[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node]]"
  - "[[TASK-0760-The-Status-Row-And-The-Review-Desk-Use-The-Five-Answers]]"
  - "[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"
  - "[[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked]]"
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

## Tasks

The plan is `plan/PLAN.md`. TASK-0756 to TASK-0759 record code written before it had a task; TASK-0760 to TASK-0762 are what remains.

## Open questions

1. ~~Where is a card stored?~~ Answered by the build (TASK-0756): in `.cockpit/cards.json` under the project, beside the approvals. It is gitignored and survives a sidecar restart. The note keeps the answer, not the question.
2. ~~How does the bar fit beside the terminal at 700 px high?~~ Answered by TASK-0758's measurements. At 1280×700 a three-option card is 194 px and shows in full, and the terminal keeps 17 rows. At 900×700, the app's minimum width, a long card scrolls inside its 46 % cap while its five answers stay pinned in view. The quiet bar is one 35 px line, taken from the note area, where nothing sat before.
3. ~~**Does a card that arrives take the page?**~~ **Answered.** Edwin, 2026-10-29: "wait". A card that arrives does not take the page. The scope above says opening a card opens its note. The build does not navigate away from a note Edwin is reading when a card arrives; it opens the card's note only when no note is open, or when he presses o or the card's link. This follows D10's "came to you where you already were". Recommendation: keep it.
4. ~~**Does D1's rename cover permission prompts?**~~ **Answered.** Edwin, 2026-10-29: "keep". Prompts keep Approve and Deny. The bar and the project card both offer Approve and Deny for a prompt, not the five answers. D1 says every surface is renamed. Recommendation: keep Approve and Deny, because a prompt's record (`granted`, `denied`) belongs to FEAT-0159 and Claude Code, and Change, Reply and Later have no meaning for it.
5. ~~**What does Defer become?**~~ **Answered.** Edwin, 2026-10-29: "keep defer". Defer stays the card's own option. An issue at triage offers Accept, Defer and Decline. Defer writes `deferred`, which no answer means. TASK-0760 keeps Defer as the card's own option; the alternative is to make it Later.

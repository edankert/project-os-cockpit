---
type: "[[task]]"
id: TASK-0757
aliases: ["TASK-0757"]
title: "The bar above the terminal shows a quiet line, the open project's permission prompt or the current card, and answers by key"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-30
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenarios 1 to 3, D1, D6 B"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "M"
due: ""
depends: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]"]
blocks: ["[[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px]]", "[[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node]]", "[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
related: ["[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
tests: []
---

# The bar above the terminal shows a quiet line, the open project's permission prompt or the current card, and answers by key

The space above the terminal now holds the bar. It shows one quiet line when nothing waits, the open project's permission prompt when one is held, and otherwise the oldest card. This code was written before the task existed; it is uncommitted.

## Definition of Done
- [x] `#answer-bar` sits between the centre pane and the terminal (`index.html`). It is hidden until the open project's sidecar is ready.
- [x] With nothing waiting, the bar is one quiet line: "Nothing waits on you in <project>", one start button per verb the overview's rows count, how many prompts wait in other projects, and "Ask the agent…", which moves the keyboard to the terminal.
- [x] The open project's permission prompt comes first, with the command in full and Approve and Deny (keys a and d). It reads the same approval record as the project card (`approvalsByWs`), so answering in either place clears both.
- [x] Otherwise the bar shows the current card: who asks, the note and passage as a link, "changed since asked" when the note was edited, the options with digit keys, and the five answers with keys a, c, r, d and l. Change and Reply open a text box; ⌘⏎ sends it and Esc closes it.
- [x] A card with several questions is answered one question at a time, with a dot per question. Accept and Reply stay disabled until every question has an answer.
- [x] The card's note opens above the bar, scrolled to its quote or heading, which is highlighted (`mark.bar-passage`).
- [x] A card that arrives while Edwin reads another note does not take the page from him; o, or the card's link, opens its note.
- [x] j and k move between cards. ⌘J focuses the bar, and its letter keys work only while it has focus, so a letter typed elsewhere never answers a card.
- [x] The bar refreshes on the sidecar's `cockpit:card` and `file-changed` events and when the sidecar becomes ready.
- [x] `npm run build` in `desktop/` passes with the bar in place. **Done:** passes on every build today; the last at the 700 px round.
- [x] ~~Seen working in the running app after a restart (TASK-0762's walk).~~ Not walked. Edwin closed FEAT-0172 without his walk on 2026-10-30 ('1 close'); TST-0106 to TST-0114 stay `active` for him to walk later.

## Fixed after merge (2026-10-29)
- Once the last card was answered, its highlight stayed in the note until the note was drawn again: `barMarkPassage` cleared the old marks only after it had found a card to mark. Found by FEAT-0175's agent. The marks are now cleared first, and `refreshBarCards` calls `barMarkPassage` when no card is left; `once the last card is answered, its highlight leaves the note` fails without the call.

## Files it touches
- `desktop/src/renderer/answer-bar.ts` (new): pure functions that turn cards into HTML.
- `desktop/src/renderer/renderer.ts`: the bar block after `cockpitApi` (`barState`, `refreshBarCards`, `paintBar`, `barMarkPassage`, `barAnswer`, `barOnKey`), plus one line each in `navigateToInner`, `attachSidecarEventStream`, `setApprovals` and the sidecar's `ready` handler.
- `desktop/src/renderer/index.html`: the bar's element and its script tag.

## Notes
- FEAT-0172 says opening a card opens its note. The build does that for a card Edwin opens, and for a card that arrives when no note is open. It does not navigate away from a note he is reading. This follows D10's rule that an item which comes to you where you are keeps you there. FEAT-0172 open question 3 asks whether that is right.
- The permission prompt offers Approve and Deny, not the five answers. FEAT-0172 open question 4 asks whether D1's rename covers it.

## Handoff (2026-10-29)

- **What was done.** The bar is built and committed (1e379d9, e8c0883). It was seen working in a separate Electron instance against a copy of the notes: the passage is highlighted, the keys work, answers land in the note, and it reads in both themes at 1280×700 and 900×700. TST-0114 (5164b1a) is the walk.
- **What is next.** Edwin restarts the cockpit and walks [[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]. That walk ticks the last box here and in TASK-0758 (whether 35 px taken from the note is acceptable) and TASK-0762.
- **Why it stops here.** Restarting Edwin's running app is his decision. His "please restart" earlier today was for that moment, not standing permission.
- **Approaches set aside.** A card that arrives does not take the page from a note Edwin is reading; it waits for o. This is FEAT-0172 open question 3, and the recommendation is to keep it.
- **Edwin's decisions in his words.** D1: "the five answers". D6: "B" (a card that grows). D10: return to where you came from. TASK-0754: "Record who, refuse nothing".

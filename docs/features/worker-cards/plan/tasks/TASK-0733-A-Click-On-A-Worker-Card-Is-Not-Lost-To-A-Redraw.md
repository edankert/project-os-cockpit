---
type: "[[task]]"
id: TASK-0733
aliases: ["TASK-0733"]
title: "A click on a worker card is not lost when the cards are redrawn between the mouse press and the release"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'I don't seem to be able to select the main worker again (I can select the independent reviewer one but then I cannot select the main one again.'"
  - "Edwin 2026-10-27 (TASK-0723): 'I have been unable to select the main worker when it was in waiting for you mode.'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0723-A-Selected-Card-Shows-It-Is-Selected-While-Its-Prompt-Is-Held]]"]
tests: []
---

# A click on a worker card is not lost to a redraw

Clicking main's card after selecting the independent reviewer's often did nothing. The selection code is right: a direct `.click()` in the live harness selects the reviewer and then main every time.

The click itself was lost. `drawWorkerCards` rebuilds every card, and it runs on every state event from the session: several a second while a worker is busy. A click is a press and a release on the same element. When the card under the pointer is replaced between the two, the browser fires no click. Measured in the live harness with real mouse input: four clicks with no redraw all selected their card; with one `drawWorkerCards()` between press and release, neither click selected anything.

So TASK-0723's cause (a hidden selection ring) was at most part of that report. The same loss hits the squares and note links inside the cards.

## Definition of Done

- [x] While the mouse button is down over the worker cards, a redraw is held, and it runs once just after the release, after the click has been delivered. *Evidence:* `pressGuard` in `renderer.ts`: `drawWorkerCards` asks `holdWorkerCards` first; a press on `#worker-cards` holds the redraw, and the release runs the last one held in a timer, after the click. Live harness, real mouse input: the reviewer and then main are selected with a `drawWorkerCards()` between press and release; before the fix, neither was.
- [x] A release outside the cards, or a cancelled press, also runs the held redraw, so nothing is held for good. *Evidence:* the release listens on the document, for `pointerup` and `pointercancel`.
- [x] The Projects panel is held the same way: a busy session redraws its project's card whenever the card's summary line changes. *Evidence:* `paintAttention` asks `holdAttention` first and, at the release, paints the entries as they are then.
- [x] Tests: the live harness's real-input run selects the reviewer and then main with a redraw between press and release; a unit test that a redraw during a press is held and runs once on release; a mutation removing the hold fails it. *Evidence:* `project-cards.test.mjs`, "a redraw during a press is held and runs once, after the release"; 6 mutations each fail it (no hold on either surface, run before the click, never released, first redraw kept, cancel ignored). Desktop 340 passed. Register: dated line on `shell.agents.worker-cards`; [[CHG-20261027-A-Click-On-A-Worker-Card-Is-Not-Lost-To-A-Redraw]].

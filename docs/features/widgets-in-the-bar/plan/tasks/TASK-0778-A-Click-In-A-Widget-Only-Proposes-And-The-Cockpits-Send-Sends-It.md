---
type: "[[task]]"
id: TASK-0778
aliases: ["TASK-0778"]
title: "A click in a widget only proposes an answer, and the cockpit's Send sends it"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D8"]
parent: "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
effort: "M"
due: ""
depends: ["[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]"]
blocks: []
related: ["[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]", "[[ADR-0042-What-May-Be-Framed]]"]
tests: ["[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]]"]
---

# A click in a widget only proposes an answer, and the cockpit's Send sends it

A click in a widget proposes an answer and sends nothing. The cockpit shows the proposal as text beside its own Send button, outside the frame, and only Send sends it.

## Definition of Done
- [x] A message from the bar's current widget frame shows its proposed answer as text beside Send. Nothing is sent until Edwin presses Send. Send is held for half a second after the proposal changes (ADR-0046 decision 7).
- [x] A message from any other source is ignored. One that claims to be a widget's is logged to the window's console, at most 20 times per card.
- [x] Send records and delivers the text shown, as a question card's answer is (FEAT-0173). `card_widget.py` refuses an Accept with no text and leaves the card open.
- [x] One test frames a real widget in Electron, as `tests/test_write_origin.py` frames a real page, and proves a click proposes without sending. The widget's button is clicked inside its own frame as a user gesture, because a hidden window sends synthetic mouse input to its top frame only; Send gets a real mouse click.
- [x] A TST note under `docs/tests/acceptance/` walks FEAT-0176's five acceptance lines: [[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]].

## Files it touches
- `desktop/src/renderer/bar-widget.ts`.
- `desktop/src/renderer/renderer.ts`: one `message` listener on the window, `barOnMessage`, which hands each message to `barWidgetOnMessage`. It is named so the Electron test runs it from the built bundle.
- `desktop/tests/bar-widget.test.mjs`, the Electron test in `tests/test_card_widget.py`, and `docs/tests/acceptance/TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It.md`.

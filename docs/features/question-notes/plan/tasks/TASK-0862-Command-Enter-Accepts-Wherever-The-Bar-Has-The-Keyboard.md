---
type: "[[task]]"
id: TASK-0862
aliases: ["TASK-0862"]
title: "⌘⏎ accepts wherever the bar has the keyboard"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those]]"]
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: ["[[TST-0132-The-Bar-Ticks-Several-Options-By-Mouse-And-By-Keyboard]]"]
---

# ⌘⏎ accepts wherever the bar has the keyboard

The bar shows "⌘⏎ accept" on a question card, but the keys only work while Edwin types in a text box. With the keyboard on the bar itself, nothing happens, because `barOnKey` in `desktop/src/renderer/renderer.ts` returns on any ⌘ key. An agent saw this during the pre-walk of TST-0130.

## Definition of Done

- [x] With the keyboard on the bar, or on an option in it, ⌘⏎ and Ctrl+⏎ accept the card on screen when Accept is on, and do nothing when it is off.
- [x] They act only on a card whose key hint shows them, and never on the lapsed list or a quiet bar. A focused button is not pressed as well, so one press sends one answer.
- [x] Other ⌘ keys still pass through the bar untouched.
- [x] A test in `desktop/tests/answer-bar-wiring.test.mjs` fails without the change.

## Outcome

`barOnKey` now acts on ⌘⏎ and Ctrl+⏎ before it drops the other ⌘ keys. A lapsed card no longer shows "⌘⏎ accept" in its key hint, because the keys leave it alone on the bar. ⌘⏎ typed in a note box works as before, also on a lapsed card.

Five cases were added to `answer-bar-wiring.test.mjs`. With the change taken out, three fail: both keys accepting once, doing nothing while Accept is off, and leaving a lapsed card alone. The other two guard against a held key and other ⌘ keys.

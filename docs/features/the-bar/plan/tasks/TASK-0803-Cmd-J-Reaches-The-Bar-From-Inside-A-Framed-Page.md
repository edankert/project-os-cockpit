---
type: "[[task]]"
id: TASK-0803
aliases: ["TASK-0803"]
title: "⌘J reaches the bar when the keyboard is inside a widget or another framed page"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]], Agent pre-walk, 2026-10-29"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked]]"]
related: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]", "[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
tests: []
---

# ⌘J reaches the bar from inside a framed page

After Edwin clicks an option in a widget in the bar, ⌘J does nothing, so he cannot get back to the bar's keys without the mouse. The agent pre-walk of TST-0111 found it on 2026-10-29. The same happens inside a design round's page or any other page in a frame.

The cause: ⌘J is handled only by a `keydown` listener on the cockpit window's own document (`desktop/src/renderer/renderer.ts`). A key typed inside a sandboxed frame goes to the frame's document and never reaches that listener, and the app menu in `desktop/src/main.ts` has no ⌘J item to catch it first.

The fix is a ⌘J item in the app menu. On macOS a menu shortcut fires before any page sees the key, including a page in a frame. Its click tells the window to put the keyboard in the bar. The other design, moving focus to the bar after every proposal, was not chosen: it would take the keyboard away from a widget that has a text field.

## Definition of Done
- [x] The View menu has "Answer bar" with ⌘J. Its click sends `menu:focus-bar` to the window.
- [x] The preload exposes `menu.onFocusBar`, and the renderer subscribes it to the same function the `keydown` listener uses, which focuses the bar when the bar is shown.
- [x] Off macOS the menu item has no shortcut, because Ctrl+J is a line feed in a terminal. The `keydown` listener still handles Ctrl+J there, as before.
- [x] A test fails without the menu item, and one fails if the menu's message does not focus the bar.
- [x] TST-0111 says ⌘J works after a click inside the widget.
- [x] A change note and a register line.

## Files it touches
- `desktop/src/main.ts`: the View menu.
- `desktop/src/preload.ts`: `menu.onFocusBar`.
- `desktop/src/renderer/renderer.ts`: `barTakeFocus`, the `keydown` listener, the menu subscription and the bridge's type.
- `desktop/harness/*.html`: the stubbed bridge gains `onFocusBar`.
- `desktop/tests/answer-bar-wiring.test.mjs`.

## Result

Done 2026-10-29 in [[CHG-20261029-X-Cmd-J-Reaches-The-Bar-From-Inside-A-Widget]]. The new test in `desktop/tests/answer-bar-wiring.test.mjs` failed for each of three breaks: the menu item renamed, its message renamed, and `barTakeFocus` focusing a hidden bar. Desktop suite 497 passed. The menu shortcut itself fires only in the real window, so Edwin's walk of TST-0111 step 8 is what shows it.

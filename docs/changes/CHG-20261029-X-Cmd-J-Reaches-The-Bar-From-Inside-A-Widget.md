---
type: "[[change]]"
id: CHG-20261029-X-Cmd-J-Reaches-The-Bar-From-Inside-A-Widget
aliases: ["CHG-20261029-X-Cmd-J-Reaches-The-Bar-From-Inside-A-Widget"]
title: "⌘J reaches the bar from inside a widget or another framed page"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
date: 2026-10-29
commit: "712e331"
related: ["[[TASK-0803-Cmd-J-Reaches-The-Bar-From-Inside-A-Framed-Page]]", "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]", "[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]]"]
---

# ⌘J reaches the bar from inside a widget or another framed page

After a click inside a widget in the bar, ⌘J now moves the keyboard back to the bar, so `a` sends the card without the mouse. Before, ⌘J did nothing once the keyboard was inside any framed page. The agent pre-walk of TST-0111 found it.

## What changed
- The View menu has a new item, **Answer bar**, with ⌘J on macOS. A menu shortcut fires before any page sees the key, including a page in a frame. Its click sends `menu:focus-bar` to the window (`desktop/src/main.ts`).
- The preload passes it on as `menu.onFocusBar`, and the renderer answers it with `barTakeFocus`, the same function its own ⌘J listener now calls. It focuses the bar only while the bar is shown.
- Off macOS the menu item has no shortcut, because Ctrl+J is a line feed in a terminal. The renderer's listener still handles Ctrl+J there.
- TST-0111 step 8 now clicks inside a widget before pressing ⌘J. TST-0109 step 4 now types a reason when it accepts from the status row, so the Decision record line it compares against is written.

## Verification
- `desktop/tests/answer-bar-wiring.test.mjs`, "⌘J typed inside a framed page reaches the bar through the app menu". It failed for each of three deliberate breaks.
- Desktop suite: 497 passed, 0 failed.

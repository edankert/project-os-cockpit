---
type: "[[change]]"
id: CHG-20261029-I-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes
title: "An agent's widget opens framed in the bar; a click in it only proposes an answer, and the cockpit's Send sends the text shown"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0776-An-ADR-Says-What-A-Framed-Widget-May-Send-To-The-Cockpit]]", "[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]", "[[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It]]"]
commit: "6c15fde"
pr: ""
impacts: ["src/project_os_cockpit/card_widget.py", "src/project_os_cockpit/cli.py", "desktop/src/renderer/bar-widget.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "tests/test_card_widget.py", "desktop/tests/bar-widget.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]", "[[ADR-0042-What-May-Be-Framed]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]", "[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]]"]
---

# An agent's widget opens in the bar and only proposes

## Summary

An agent can now file a card whose body is its own small HTML page, and the bar above the terminal shows that page in a frame. A click in the page puts a proposed answer beside the cockpit's Send button and sends nothing. Edwin presses Send, and the card is answered with the text he sees. The page cannot write to the sidecar, read the cockpit, or put text beside Send from anywhere but its own frame.

## What changed

- **A `widget` card names an HTML file under `docs/`.** `card_widget.py` checks it when the card is filed and keeps its path relative to `docs/`. A file outside `docs/` (including through a symlink or `..`), a missing file and a file that is not HTML are refused with a message saying why.
- **The bar frames the page** from the sidecar's `/framed/` route with `sandbox="allow-scripts"` and no other flag, under the line "Made by … · sandboxed, cannot send". The card's note is open above it, as for every card.
- **A click proposes.** The page posts `{cockpitWidget: 1, propose: "<text>"}` to the cockpit window. The window's one `message` listener, `barOnMessage` in `renderer.ts`, passes it to `barWidgetOnMessage` in `bar-widget.ts`. The text is shown beside Send only when the message came from the bar's current widget frame, for the card on screen, with a null origin, and is 1 to 500 characters. Control and text-direction characters are removed. Any other message is ignored; one that claims to be a widget's is logged to the window's console, at most 20 times per card.
- **Send sends the text shown.** Until a proposal arrives there is no Send button, only a line saying to choose in the widget. Send is greyed for half a second after the proposal changes, so a widget cannot swap the text as Edwin clicks. The row offers Reply, Decline and Later; Accept and Change are replaced by Send. The sidecar records Send as "Accept — <text>" and delivers it as it does a question card's answer, and refuses an Accept with no text.
- **`cockpit ask --widget` is two helpers in `cli.py`,** `add_widget_option` and `apply_widget_option`. `cockpit ask` itself is TASK-0763's and was not in this branch; its `cmd_ask` calls the two helpers once both are merged.
- **ADR-0046 is proposed.** It records what a framed widget may send to the cockpit and why. Edwin decides it; the code follows its option 2.

## Why

DES-0018 D8: Edwin agreed that an agent may send a framed page into the bar for a request the cockpit's own cards do not cover, provided the page can only propose and never send. FEAT-0170 had already stopped a framed page writing to the sidecar. ADR-0042 says any new path out of the frame is a security change, which is why ADR-0046 states this one.

## Verification

- `tests/test_card_widget.py`: 8 tests against a real sidecar. The last frames a real widget in a hidden Electron window, with the bar's built scripts and `barOnMessage` taken from the built `renderer.js`. On load the widget tries to answer its own card and tick a box (with `fetch`, `no-cors` and `sendBeacon`), read the sidecar, read the cockpit's page and navigate the cockpit; a second framed page keeps proposing "Option EVIL". All fail. A click in the widget then shows "Option B" beside a greyed Send, and the card stays open with the note unchanged. A real mouse click on Send answers the card with "Option B" and the note records it.
- `desktop/tests/bar-widget.test.mjs`: 9 tests of the frame's attributes, the sender check, the message's shape, the hold, the keys and the answer body.
- Mutation testing (break the code on purpose, check that a test fails): 18 mutations, each failing a test. They removed the `docs/` containment check, the HTML check, the refusal of an empty Send, each of the four sender checks, the 500-character limit, the character cleaning, the half-second hold, the `a` key's guard, the text Send carries, the line shown before a proposal, the sandbox's single flag, the escaping of the proposal, the log cap, the listener's call that shows the proposal, and FEAT-0170's `Origin` guard.

---
type: "[[change]]"
id: CHG-20261029-G-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar
title: "A proposed edit is drawn in the note as a tracked change, a whole item is accepted or sent back, and a design round's board is chosen, each from the bar"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0769-A-Proposed-Edit-Is-Drawn-In-The-Note-As-A-Tracked-Change]]", "[[TASK-0770-An-Accepted-Edit-Is-Applied-By-The-Agent-And-The-Card-Closes-When-The-Note-Matches]]", "[[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar]]", "[[TASK-0772-A-Design-Rounds-Board-Is-Chosen-And-Its-Comments-Sent-From-The-Bar]]"]
commit: "ef88663"
pr: ""
impacts: ["src/project_os_cockpit/card_edit.py", "src/project_os_cockpit/card_item.py", "src/project_os_cockpit/card_design.py", "src/project_os_cockpit/cards.py", "src/project_os_cockpit/note_writes.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/bar-edit.ts", "desktop/src/renderer/bar-item.ts", "desktop/src/renderer/bar-design.ts", "desktop/src/renderer/answer-bar.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html", "tests/test_card_edit.py", "tests/test_card_item.py", "tests/test_card_design.py", "desktop/tests/bar-edit.test.mjs", "desktop/tests/bar-design.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[REQ-0026-Only-Human-Owned-Transitions]]", "[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# A proposed edit, a whole item and a design round are judged from the bar

Three new kinds of card ask Edwin to judge a note rather than answer a question: `edit`, `accept` and `design`. Each is answered from the bar above the terminal, with the note or the round's page above it.

## A proposed edit (`kind: edit`)

**What an agent sends.** `payload: {old, new}`, or `old` and `new` beside the title. The old text must be in the note's file exactly once, or the card is refused with the reason. An empty `new` deletes the passage.

**What Edwin sees.** The note above draws the change as a tracked change: the old text struck, the new text marked after it. The note's file does not change. If the old text later moves or is edited, the card says "The old text is no longer in the note" and draws nothing.

**What each answer does.**

- **Accept** writes nothing into the note. The agent is sent a prompt naming the note, the old text and the new text, and asking it to apply them (DES-0018 D5). The card stays in the bar as "Accepted, waiting for the edit", offering only Later. It closes when the note holds the new text.
- **Decline** writes a Decision record line, "Declined a proposed edit", quoting both texts. The text is untouched.
- **Change** sends Edwin's words to the agent as a revised proposal and writes nothing.

## A whole item (`kind: accept`)

**What Edwin sees.** The moves the note's status row offers, under Accept and Decline, and any other move (an issue's Defer) as the card's own option. The bar says what each answer does: "Accept makes it open; Decline makes it declined".

**What each answer does.**

- **Accept and Decline** make the status row's change through `stamp_transition`, with the same Decision record heading. Only Edwin's signed answer moves a status; an unsigned one leaves the card open with the reason.
- **Change** sends the item back with one line, written as a Decision record line and delivered to the session.
- **A feature at review** is accepted without a status move (an assumption, FEAT-0174's open question, reading (a)). Edwin's `approved` review verdict is written under his name, unless another reviewer's verdict is already there, which is kept. The agent is asked to close the feature out.
- **A card for a note with no human move** is refused when filed, naming its type, status and REQ-0026.

## A design round (`kind: design`)

**What an agent sends.** A design note, `payload.boards` (one to nine names), and optionally `payload.page`. Without a page, the note's `asset:` is used. The page must be an HTML file inside `docs/`.

**What Edwin sees.** The round's page framed in the centre pane by the viewer, as `~view/<page>`. No web browser opens. The bar shows one button per board. A click on a board's button chooses it and opens a comment box for it; Enter pins a numbered comment to that board. The bar reads, for example, "Board B chosen · 2 comments", and Accept reads "Send".

**What each answer does.**

- **Send** needs a chosen board. It writes one line under the design's "Revisions" and sends the agent the chosen board and every comment, each with its board.
- **Change** sends the round back for another, with Edwin's words and the comments, and also writes one Revisions line.

A click inside the framed page pins nothing yet. The frame cannot tell the cockpit where it was clicked; the message a frame may send the window is FEAT-0176's ADR (ADR-0046).

## For other kinds of card

- `cards.register_kind` takes an optional `changed` handler, run when a live card's note file changes. `server.py` calls it from one subscriber in the file-changed path.
- An answer may carry `prompt`, the exact text the session is sent; `cards.delivery_text` returns it.
- A bar kind may name what the centre pane opens instead of its note (`opens`). A kind's own text box (`data-bar-kind-text`) gets its typed letters; only Enter and Escape go to the kind.
- The bar's answer keys now follow the answers a kind offers. Before, `a` answered Accept on a card that did not offer it.
- `note_writes` gained `append_revision` (one line under "Revisions") and `record_human_review` (a person's review of a feature at review).

## Tests

- `tests/test_card_edit.py` (18), `tests/test_card_item.py` (13) and `tests/test_card_design.py` (9). `desktop/tests/bar-edit.test.mjs` (11) and `desktop/tests/bar-design.test.mjs` (7).
- 33 mutations of the sidecar's new rules and 15 of the bar's each fail a test.
- Checked in a hidden Electron window on the live harness, against a sidecar on this code. The tracked change was drawn and struck; the design page was framed and a comment pinned from a board's button; Send wrote one Revisions line; an accepted edit closed when its note was edited.

## Not yet

- Sending an accepted edit's prompt to the next session when the one that asked has ended is FEAT-0173's TASK-0764.
- Edwin has not walked TST-0109.

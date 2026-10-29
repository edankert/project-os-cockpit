---
type: "[[task]]"
id: TASK-0772
aliases: ["TASK-0772"]
title: "A design round's board is chosen, and its pinned comments sent, from the bar"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-10-29"
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Everything stays in the cockpit' and round 3 scenario 8"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "L"
due: ""
depends: ["[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
blocks: []
related: ["[[ADR-0042-What-May-Be-Framed]]", "[[FEAT-0069-Annotate-To-Request]]"]
tests: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# A design round's board is chosen, and its pinned comments sent, from the bar

A design round is judged without a web browser. The round's HTML page is framed in the centre pane, a click on a board pins a numbered comment to it, and the bar holds the chosen board, the comment count and Send.

## Definition of Done
- [x] A `design` card names a DES note and its round's HTML page. The page is framed in the centre pane as today (ADR-0042).
- [x] A click on a board's button in the bar pins a numbered comment to that board, reusing FEAT-0069's pins. *Was: "A click on a board". Edwin chose the button in the bar on 2026-10-29 (card 0eaa6b9b0453, under "Decision record"): ADR-0046 accepts messages only from the bar's widget frame, so a click inside the framed round cannot pin.*
- [x] The bar shows the chosen board, the number of comments, and Send.
- [x] Send writes one line under the design's "Revisions" heading and sends the chosen board and every comment, with its board, to the session that asked.
- [x] No step opens a web browser.
- [x] A TST note under `docs/tests/acceptance/` walks FEAT-0174's six acceptance lines. Its ID is allocated by the main session: TST-0109.

## Files it touches
- `src/project_os_cockpit/card_design.py` (new), registered through TASK-0761's table.
- `src/project_os_cockpit/note_writes.py`: a new function that appends one line under "Revisions".
- `src/project_os_cockpit/review.py`: read FEAT-0069's pins; change only if they cannot name a board.
- `desktop/src/renderer/bar-design.ts` (new), `desktop/src/renderer/index.html` (one script tag), `desktop/src/renderer/renderer.css`.
- `desktop/src/renderer/renderer.ts`: where the design page is framed, for the click that pins.
- `tests/test_card_design.py` (new), `desktop/tests/bar-design.test.mjs` (new), `docs/tests/acceptance/TST-####-*.md` (new).

## Notes
- A click inside a sandboxed frame does not reach the cockpit unless the page posts a message. Check first how FEAT-0069 pins work. If they work only on images, a board click needs a message from the frame to the cockpit window, which is the channel FEAT-0176's ADR decides (TASK-0776). In that case this task waits for that ADR.

## Assumption, open to Edwin

- **Built without waiting for the widget ADR** (ADR-0046, FEAT-0176's TASK-0776). The round's page is framed by the existing viewer, unchanged. A frame with no same-origin flag cannot tell the cockpit where it was clicked, so a comment is pinned from the board's button in the bar. ADR-0046 may give a frame a way to post a message to the window; a click on a board in the page could then pin the same comment, and this task's second box could be ticked.

## What was built (2026-10-29)

- `card_design.py` registers the `design` kind. A card must name a design note. Its page is `payload.page` (under `docs/`, or beside the note) or the note's own `asset:`, and it must be an HTML file inside `docs/`. It must name one to nine boards.
- The bar opens the page as `~view/<page>` instead of the note, through a new optional `opens` field on a bar kind. So the round is framed in the centre pane as any framed page is (ADR-0042).
- `bar-design.ts` shows one button per board. A click on a board's button chooses it and opens a comment box for that board; Enter pins the comment, numbered, and Escape closes the box. A number key chooses a board, and `p` opens a box for the chosen one. Keys typed in the box are text, never answers. Accept reads "Send".
- Send needs a chosen board. It writes one line under "Revisions" through the new `note_writes.append_revision`, which folds any line breaks into spaces. Then it sends the session the chosen board and every comment, each with its board. Change sends the round back for another, with Edwin's words and the comments, and also writes one Revisions line. Decline and Reply are a question's.
- Each comment carries FEAT-0069's anchor, `review.normalise_anchor({"variant": <board>})`: a named board, never a coordinate.

## Left open

- **"A click on a board pins a numbered comment to that board"** holds for the board's button in the bar, not for a click on the board in the framed page. That waits for ADR-0046, as the note above says. The box stays unticked.

## Evidence

- `tests/test_card_design.py`: 9 tests, including one revision line only, the next section untouched, a page outside `docs/` refused, and the anchor's shape.
- `desktop/tests/bar-design.test.mjs`: the page opened in the viewer, the boards, the click that pins, Enter, Escape, `p`, the count, Send's label and what Send carries.
- Checked in a hidden Electron window: the page was framed at `~view/designs/…`, a click on board B's button focused a comment box, typing `a` in it did not answer, Enter listed the comment under B, and Send wrote one line under "Revisions".

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-10-29 (user:edwin)
> How should a comment be pinned to a design round's board?
> → Accept

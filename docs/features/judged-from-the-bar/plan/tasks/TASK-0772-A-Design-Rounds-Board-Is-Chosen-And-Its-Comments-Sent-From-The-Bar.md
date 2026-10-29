---
type: "[[task]]"
id: TASK-0772
aliases: ["TASK-0772"]
title: "A design round's board is chosen, and its pinned comments sent, from the bar"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Everything stays in the cockpit' and round 3 scenario 8"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "L"
due: ""
depends: ["[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
blocks: []
related: ["[[ADR-0042-What-May-Be-Framed]]", "[[FEAT-0069-Annotate-To-Request]]"]
tests: []
---

# A design round's board is chosen, and its pinned comments sent, from the bar

A design round is judged without a web browser. The round's HTML page is framed in the centre pane, a click on a board pins a numbered comment to it, and the bar holds the chosen board, the comment count and Send.

## Definition of Done
- [ ] A `design` card names a DES note and its round's HTML page. The page is framed in the centre pane as today (ADR-0042).
- [ ] A click on a board pins a numbered comment to that board, reusing FEAT-0069's pins.
- [ ] The bar shows the chosen board, the number of comments, and Send.
- [ ] Send writes one line under the design's "Revisions" heading and sends the chosen board and every comment, with its board, to the session that asked.
- [ ] No step opens a web browser.
- [ ] A TST note under `docs/tests/acceptance/` walks FEAT-0174's six acceptance lines. Its ID is allocated by the main session.

## Files it touches
- `src/project_os_cockpit/card_design.py` (new), registered through TASK-0761's table.
- `src/project_os_cockpit/note_writes.py`: a new function that appends one line under "Revisions".
- `src/project_os_cockpit/review.py`: read FEAT-0069's pins; change only if they cannot name a board.
- `desktop/src/renderer/bar-design.ts` (new), `desktop/src/renderer/index.html` (one script tag), `desktop/src/renderer/renderer.css`.
- `desktop/src/renderer/renderer.ts`: where the design page is framed, for the click that pins.
- `tests/test_card_design.py` (new), `desktop/tests/bar-design.test.mjs` (new), `docs/tests/acceptance/TST-####-*.md` (new).

## Notes
- A click inside a sandboxed frame does not reach the cockpit unless the page posts a message. Check first how FEAT-0069 pins work. If they work only on images, a board click needs a message from the frame to the cockpit window, which is the channel FEAT-0176's ADR decides (TASK-0776). In that case this task waits for that ADR.

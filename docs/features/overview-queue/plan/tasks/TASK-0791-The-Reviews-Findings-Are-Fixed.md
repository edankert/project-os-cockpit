---
type: "[[task]]"
id: TASK-0791
aliases: ["TASK-0791"]
title: "The review's findings are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-one review of FEAT-0177 at 87ad359, two reviewers from a clean context, 2026-10-29"]
parent: "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"
effort: "M"
due: ""
depends: ["[[TASK-0781-A-Sitting-Steps-Through-The-Queue-With-The-Side-Panes-Hidden]]"]
blocks: []
related: ["[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]", "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"]
tests: ["[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
---

# The review's findings are fixed

Two reviewers read commit 87ad359 from a clean context. One of them read it before FEAT-0174's `card_item.py` was merged, so each finding is checked again at the current main before it is fixed. The verdicts and what was done are in the feature note's Review section.

## Definition of Done
- [x] 1. A row answered in one project no longer hides the row with the same ID in another project, and a row the sidecar still lists after the answer comes back.
- [x] 2. Accepting a proposed requirement's row makes the next overview payload drop it (Python test through the routes). A row whose answer is only recorded stays on the list, and the bar says it still waits. The feature note says which row types an answer decides.
- [x] 3. The project card and the badges are checked against D10. Where they open an item that waits on Edwin, it goes through the same open-and-return path, and the bar's first line names the place he came from.
- [x] 4. Esc on a row's card withdraws the card, so the card store keeps no open card for a row nobody answered.
- [x] 5. A triage answer with an option out of range is refused with a message, not a server error.
- [x] 6. A row card's answer is never handed to a session, because Edwin asked it himself.
- [x] 7. Later on a row steps to the next counted row, as "Sit through all N" counts them; a row resting under a planned phase is not selected.
- [x] 8. TST-0112 lists the automated tests that guard each acceptance line, with the counts run. It is not marked walked.
- [x] Each fix is broken on purpose and a test fails; restored after.

## Files it touches
- `desktop/src/renderer/overview-queue.ts`, `phase-list.ts`, `renderer.ts`.
- `src/project_os_cockpit/card_rows.py`, `card_triage.py`, `cards.py` (`CardStore.deliveries` only), `server.py` (one route).
- `desktop/tests/overview-queue.test.mjs`, `sitting.test.mjs`, `queue-harness.mjs`, `tests/test_card_rows.py`.

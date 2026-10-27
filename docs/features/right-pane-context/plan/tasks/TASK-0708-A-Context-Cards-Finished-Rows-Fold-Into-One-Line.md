---
type: "[[task]]"
id: TASK-0708
aliases: ["TASK-0708"]
title: "In a context card that mixes open and finished rows, the finished rows fold into one line with a solid square each, as the overview draws them, never a filter, and FEAT-0166's criteria are proved"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"
effort: "S"
due: ""
depends: ["[[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is]]", "[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]"]
blocks: []
related: []
tests: ["[[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
---

# In a context card that mixes open and finished rows, the finished rows fold into one line with a solid square each, as the overview draws them, never a filter, and FEAT-0166's criteria are proved

The one addition DES-0017 makes to today's context cards, and the close-out work for FEAT-0166.

## Definition of Done

- [x] In a card that mixes open and finished items, the finished rows fold into one line at the card's bottom, "▸ N done", followed by one small solid square per row in its note's type colour, drawn with the overview's square as TASK-0705 reuses it (DES-0004; FEAT-0167, decision 6). *Evidence:* `buildContextFold` in `renderer.ts`: a nested `<details class="ctx-fold">` after the open rows, its summary the cards' `▸`, `N done` and one `makePhaseSquare` per row at 9 px. The bucket, state and corner dot are the sidecar's: each context item now carries `square` from `cockpit.PhaseSquares`, so a cancelled row is slit and an unproven one inverted, as on the overview. A screenshot against the built stylesheet showed the line.
- [x] Clicking the line opens the rows in place; hovering a square names its row. *Evidence:* the rows are the navigator's rows inside the `<details>`, so opening it shows them in place; a square has no click of its own, so a click anywhere on the line opens the fold. Hover is the overview square's own text, `TASK-0003 Title (cancelled) — resolved, nothing delivered`.
- [x] A card whose items are all finished stays closed, as today; a card with none finished is unchanged. *Evidence:* `contextCardFold` in `completed-work.ts` folds only a card holding both.
- [x] Nothing is hidden: no setting, toggle or page state removes a row. The code comment beside the fold says why this is not TASK-0269's filter. *Evidence:* the TASK-0708 paragraph in `renderContextGroup`'s comment. The rows stay in the page inside the `<details>`, so `openGroupsContaining` still finds the active row and opens its fold. A long mixed card still folds its open rows on length, and `… N more` shows only those.
- [x] Renderer tests: a mixed card folding; opening it; the hover name; an all-finished card closed; no row lost. *Evidence:* `desktop/tests/context-fold.test.mjs`, 5 tests running the built `renderContextGroup` against a fake DOM, and `tests/test_context_squares.py`, 2 tests. `context-pane.test.mjs`'s no-mark test now checks the drawing calls, not the comment's words. Desktop 267 passed, pytest 2380 passed, 16 skipped. Thirteen mutations each failed a test, among them an all-finished card folding, a finished row dropped, squares taking the click, the fold open by default, `… N more` showing finished rows, the sidecar's state ignored, the fold above the open rows, and the sidecar dropping the corner dot.
- [x] Each of FEAT-0166's 6 criteria is ticked with its proof. *Evidence:* FEAT-0166, "Verification". Criterion 5 said "N green squares"; it now says the overview's square in each note's type colour, which is what was built and what Edwin asked for on 2026-10-27.
- [x] TST-0102 is matched to what was built and moved from `draft` to `active`. *Evidence:* step 3 and its expected line no longer say "green squares".
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.context.pane` row extended with the fold, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* dated lines on `shell.context.pane` and `api.read.note`, and a log line; [[CHG-20261027-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]].

## Steps

- [x] Read TASK-0274's comment in `renderContextGroup` first.

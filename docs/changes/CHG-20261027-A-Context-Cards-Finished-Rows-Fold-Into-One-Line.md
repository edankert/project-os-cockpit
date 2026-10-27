---
type: "[[change]]"
id: CHG-20261027-A-Context-Cards-Finished-Rows-Fold-Into-One-Line
title: "A context card that mixes open and finished rows folds the finished ones into one line of the overview's squares"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]", "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "3a8a722"
pr: ""
impacts: ["src/project_os_cockpit/cockpit.py", "desktop/src/renderer/completed-work.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[CHG-20261027-A-Worker-Cards-Third-Line-Shows-The-Tasks-Of-Its-Feature]]"]
---

# A context card's finished rows fold into one line

## Summary

In the right pane's context, a card that holds both open and finished rows now shows its open rows as before. Its finished rows fold into one line at the card's foot: "▸ 6 done", then one square per finished row. The squares are the overview's own (DES-0004): the note's type colour, solid when delivered, slit when cancelled, inverted when unproven. Hovering a square names its row. A click on the line opens the finished rows in place.

A card whose rows are all finished stays closed, as before. A card with none finished is unchanged. This finishes FEAT-0166's build.

## Impact

- **The context pane** (right pane, every page): mixed cards fold their finished rows into one line.
- **The sidecar**: each item in `/api/cockpit/context`'s `linked` and `backlinks` groups carries `square`, `{bucket, state, attn}`. It comes from `cockpit.PhaseSquares`, the code that builds the overview's squares, so the renderer never decides what a status means (ISS-0023).
- **Capability register**: `shell.context.pane` and `api.read.note` gain dated lines.

## Why this is not the filter TASK-0269 removed

TASK-0269 took out a switch that hid finished rows from the context. That switch emptied whole cards and said nothing about what it hid. This fold does the opposite:

- the line says how many rows it holds;
- each square names its row on hover;
- the rows stay in the page inside a `<details>`, so opening a finished note still finds its row and opens the fold;
- no setting, toggle or page state removes a row.

The comment in `renderContextGroup` says this beside the code.

## Details

- **Where the rows go.** The open rows stay at the top. A long card still folds them on length, and "… N more" shows only open rows. The finished rows sit below, in the fold.
- **A square has no click of its own.** A click anywhere on the line opens the fold; a row, once shown, opens its note.
- **An older sidecar** sends no `square`. The fold then draws each finished row as delivered.

## Verification

- **Tests:** desktop 267 passed; pytest 2380 passed, 16 skipped.
  - `desktop/tests/context-fold.test.mjs`, 5 tests, runs the built `renderContextGroup` against a fake DOM. It covers a mixed card folding at its foot, the squares and their hover text, an all-finished card closed, a card with nothing finished unchanged, no row lost across every split and through "… N more", and an older sidecar.
  - `tests/test_context_squares.py`, 2 tests: every context row's `square` equals the overview's for the same note, and the cancelled and triage marks come through.
- **A changed test:** `context-pane.test.mjs`'s "no context row has a square or any other mark in front of it" had searched `renderContextGroup`'s source for the word "square", which the new comment contains. It now checks the drawing calls. `context-fold.test.mjs` checks that every square is on the fold's line and none is in a row.
- **Mutations:** 13 mutations each failed a test. Among them: an all-finished card folding, a finished row dropped, squares taking the click, the fold open by default, "… N more" showing finished rows, the sidecar's state ignored, the fold above the open rows, and the sidecar dropping the corner dot.
- **Screenshot:** a mock card against the built stylesheet showed "▸ 6 done" and six squares, one slit and one inverted.
- **FEAT-0166's 6 criteria** each name their tests in its Verification section. Criterion 5 said "N green squares"; it now says the overview's square in each note's type colour. TST-0102 is `active` and says the same. Edwin has not walked it yet.

---
type: "[[task]]"
id: TASK-0792
aliases: ["TASK-0792"]
title: "The review's findings are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Two independent reviewers of FEAT-0174 at commit ef88663, 2026-10-29"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0770-An-Accepted-Edit-Is-Applied-By-The-Agent-And-The-Card-Closes-When-The-Note-Matches]]", "[[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar]]", "[[TASK-0772-A-Design-Rounds-Board-Is-Chosen-And-Its-Comments-Sent-From-The-Bar]]"]
tests: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# The review's findings are fixed

Two reviewers read FEAT-0174 from clean context and found eight things. Each is a box below; the feature note's "Review" section has the table.

## Definition of Done
- [x] 1. An accepted edit that only cuts words closes its card. The card records `old_seen` at filing as well as `new_seen`, and closes once the old text is gone where the new text stands. Cards filed with only `new_seen` still work.
- [x] 2. An item whose only moves are the card's own options does not offer Accept until one option is picked.
- [x] 3. Commenting on a board does not change the chosen board, and pressing a chosen board's number keeps it chosen.
- [x] 4. A waiting edit whose note is deleted is told, and its card closes.
- [x] 5. Criteria 4 and 6 of the feature say what was built, with the old wording kept visible.
- [x] 6. TST-0109 has a step for an edit that only cuts words, step 4 says Accept is relabelled Defer, and step 6 works in either order.
- [x] 7. The feature has a Verification section listing the automated tests per criterion, with counts.
- [x] 8. An `accept` card on a design is checked and has a test.

## Files it touches
- `src/project_os_cockpit/card_edit.py`, `src/project_os_cockpit/server.py` (`_cards_on_note_change` only).
- `desktop/src/renderer/bar-item.ts`, `desktop/src/renderer/bar-design.ts`.
- `tests/test_card_edit.py`, `tests/test_card_item.py`, `desktop/tests/bar-design.test.mjs`.
- The feature note, TST-0109 and one change note.

## Evidence

- 63 Python tests in `test_card_edit.py`, `test_card_item.py` and `test_card_design.py` pass; the desktop suite passes 459.
- Seven deliberate breaks each fail a test: the old `applied` rule, the `old_seen` default, the server skipping deletions, Accept offered with no pick, a Comment button that chooses, a number key that toggles, and the `note-gone` branch removed.

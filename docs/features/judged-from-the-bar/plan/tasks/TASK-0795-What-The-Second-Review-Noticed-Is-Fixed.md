---
type: "[[task]]"
id: TASK-0795
aliases: ["TASK-0795"]
title: "What the second review noticed is fixed: an editor that saves by deleting and rewriting the note no longer withdraws a waiting edit"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-two review of FEAT-0174 by two clean-context reviewers, 2026-10-29"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "S"
due: ""
depends: ["[[TASK-0792-The-Reviews-Findings-Are-Fixed]]"]
blocks: []
related: []
tests: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# What the second review noticed is fixed: an editor that saves by deleting and rewriting the note no longer withdraws a waiting edit

The second review approved FEAT-0174 and noticed three small things in the code and notes TASK-0792 changed. Each is fixed here.

## Definition of Done
- [x] 1. **A note that is missing for an instant is not taken for a deleted one.** Some editors save by deleting the file and writing it again. If the sidecar read the note in that instant, a waiting edit card was withdrawn as "note gone". On a `deleted` event the sidecar now looks again half a second later, on a timer thread, and withdraws the card only if the note is still missing. Two tests run it for real: the file is removed and written back within the half second, and the file is removed for good.
- [x] 2. **The Verification section counts the tests right.** It said `tests/test_card_edit.py` has 25 tests; it had 38 with the parametrized cases. The section now gives the counts of this run.
- [x] 3. **The design refusal test asserts the one status the route returns.** It accepted any status from 400 up; it now asserts 400 and the route's message.

## Files it touches
- `src/project_os_cockpit/server.py`, `src/project_os_cockpit/cards.py` (`note_changed` takes `on_missing`), `src/project_os_cockpit/card_edit.py` (comment).
- `tests/test_card_edit.py`, `tests/test_card_item.py`.
- The FEAT-0174 note's Verification section.

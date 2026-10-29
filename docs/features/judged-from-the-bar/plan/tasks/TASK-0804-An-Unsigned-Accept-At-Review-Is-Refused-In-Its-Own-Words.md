---
type: "[[task]]"
id: TASK-0804
aliases: ["TASK-0804"]
title: "An unsigned accept of a feature at review is refused in words that say what it would have done"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]], Agent pre-walk, 2026-10-29"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "XS"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# An unsigned accept at review is refused in its own words

An `accept` card for a feature at review records Edwin's review verdict and moves no status. When the answer is not signed by the cockpit window, it is refused, but the message said "only Edwin's answer, signed by the cockpit window, moves a status". The agent pre-walk of TST-0109 noticed that the message describes something this answer never does.

The refusal now says the answer "records a review verdict" for a feature at review, and keeps "moves a status" for every other accept card.

## Definition of Done
- [x] `card_item.answer` checks the signature after it knows whether the note is at review, and the refusal names what the answer would have done.
- [x] A test sends an unsigned accept for a feature at review: it is refused, the message says "records a review verdict" and not "moves a status", and no verdict is written. The existing unsigned-move test checks "moves a status".

## Files it touches
- `src/project_os_cockpit/card_item.py`: `_signed`, `answer`.
- `tests/test_card_item.py`.

## Result

Done 2026-10-29 in [[CHG-20261029-Y-An-Unsigned-Accept-At-Review-Is-Refused-In-Its-Own-Words]]. The new test failed with the old `card_item.py` and passes with the fix; `tests/test_card_item.py` 17 passed.

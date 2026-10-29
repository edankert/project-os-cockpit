---
type: "[[task]]"
id: TASK-0773
aliases: ["TASK-0773"]
title: "A test note's steps become a checks card"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 6"]
parent: "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
blocks: ["[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]", "[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]", "[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]"]
related: ["[[ADR-0037-A-Verdict-Is-An-Event]]", "[[REQ-0028-Evidence-Names-Its-Witness]]"]
tests: []
---

# A test note's steps become a checks card

Filing a card of kind `checks` names a TST note. The sidecar reads the note's steps the way the walk page reads them and puts them in the card, so the bar can walk them one at a time.

## Definition of Done
- [ ] A `checks` card names a TST note. The sidecar reads its steps with the walk page's reader and stores them in the card. A note with no steps is refused.
- [ ] Which writer the bar will call is decided and written here: the walk page's, or the single-check verdict route `/api/notes/mark-check`. The default is the walk page's, because FEAT-0175 says "exactly as the walk page does". This answers FEAT-0175 open question 1.
- [ ] Whether a walk from the bar needs an open release, as the walk page does, is decided and written here. This answers FEAT-0175 open question 2.
- [ ] `tests/test_card_checks.py` covers filing.

## Files it touches
- `src/project_os_cockpit/card_checks.py` (new), registered through TASK-0761's table. It reads with `acceptance.py` and `ledger.py` and changes neither.
- `tests/test_card_checks.py` (new).

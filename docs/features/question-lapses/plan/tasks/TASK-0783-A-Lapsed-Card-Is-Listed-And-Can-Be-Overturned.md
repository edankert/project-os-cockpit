---
type: "[[task]]"
id: TASK-0783
aliases: ["TASK-0783"]
title: "A lapsed card is listed for Edwin and can be overturned with a normal answer"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D2 (recorded as a reading)"]
parent: "[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"
effort: "S"
due: ""
depends: ["[[TASK-0782-A-Card-With-An-Assumption-Lapses-After-24-Hours]]"]
blocks: []
related: ["[[FEAT-0076-Escalation-With-Defaults]]"]
tests: []
---

# A lapsed card is listed for Edwin and can be overturned with a normal answer

Edwin can see which questions lapsed and answer them afterwards. A later answer is recorded beside the lapse and never erases it.

**This lapse rests on a reading Edwin has not confirmed.** His answer to D2 was "go with the suggestion", and DES-0018 never named one. DES-0018 records the 24-hour lapse into the stated assumption as the option its wording leaned toward. The lapse ships behind that caveat:

- it is built and switched on, behind one constant that turns it off;
- the change note and every lapse's Decision record line say it rests on D2 as a reading;
- FEAT-0178 asks Edwin once to confirm D2 when this task starts, and cannot reach `done` until he has confirmed it or chosen otherwise. If he chooses "stays open until answered", the constant turns the lapse off.

## Definition of Done
- [ ] The quiet bar says how many cards lapsed since Edwin last looked, and opens them. (Assumption for FEAT-0178 open question 2; the other reading is the History page's digest.)
- [ ] A lapsed card can be answered. The new answer is a second Decision record line beside the lapse, never a replacement, and it is delivered like any answer.
- [ ] Python and node tests cover each line.
- [ ] A TST note under `docs/tests/acceptance/` walks FEAT-0178's four acceptance lines and states D2's caveat. Its ID is allocated by the main session.

## Files it touches
- `src/project_os_cockpit/cards.py`: `answer` accepts a lapsed card.
- `src/project_os_cockpit/server.py`: the second Decision record line.
- `desktop/src/renderer/answer-bar.ts`: the quiet line's lapsed count. `desktop/src/renderer/renderer.ts`: opening them.
- `tests/test_card_lapse.py`, `desktop/tests/answer-bar.test.mjs`, `docs/tests/acceptance/TST-####-*.md` (new).

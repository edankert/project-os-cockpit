---
type: "[[task]]"
id: TASK-0788
aliases: ["TASK-0788"]
title: "The review's findings are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-one review of FEAT-0178 by two clean-context reviewers, 2026-10-29"]
parent: "[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"
effort: "M"
due: ""
depends: ["[[TASK-0783-A-Lapsed-Card-Is-Listed-And-Can-Be-Overturned]]"]
blocks: []
related: []
tests: ["[[TST-0113-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
---

# The review's findings are fixed

Two reviewers read FEAT-0178 from the notes and the diff. Their findings are in the feature note's Review section. Each box below is one finding.

## Definition of Done
- [x] 1. The bar's lapsed view has a way out (a Back button and Esc), is left when Edwin switches project, and never hides a newly opened card.
- [x] 2. A card on screen also shows that lapsed cards exist.
- [x] 3. Criterion 2 says what is built: the session is told the card and note IDs, and reads the assumption in the note.
- [x] 4. The message to the asking session and to a later session reads right for both, with no agent text.
- [x] 5. Overturning a lapsed card tells the session the answer replaces the assumption.
- [x] 6. A failed note write rolls back only a card that is still unanswered.
- [x] 7. A note that cannot be written is recorded on the card and logged once, not every minute.
- [x] 8. The lapse timer starts once per running server and stops when it stops.
- [x] 9. S4 says the asking agent marks the card; the known limit is written; `cockpit ask --help` says so.
- [x] 10. TST-0113 can be walked, and has a step for an ended session.
- [x] 11. FEAT-0178 says `doing`.

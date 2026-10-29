---
type: "[[task]]"
id: TASK-0797
aliases: ["TASK-0797"]
title: "What the second review noticed is fixed: an answer that overturns a lapse says whether the session was sent the lapse"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-two review of FEAT-0178 by two clean-context reviewers, 2026-10-29"]
parent: "[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"
effort: "S"
due: ""
depends: ["[[TASK-0788-The-Reviews-Findings-On-The-Question-Lapse-Are-Fixed]]"]
blocks: []
related: []
tests: ["[[TST-0113-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
---

# What the second review noticed is fixed: an answer that overturns a lapse says whether the session was sent the lapse

The second review approved FEAT-0178 and noticed three small things. Each is fixed here.

## Definition of Done
- [x] 1. **The comment and the note name the right class.** The comment above the lapse timer in `server.py` and the FEAT-0178 Review table said `CockpitServer.run`; the class is `DocsServer`.
- [x] 2. **TST-0113 step 6 is in the order its Setup gives.** It said to end the session that filed F and then file F. It now says to file F, then end that session.
- [x] 3. **The message for an overturned lapse is true whether or not the lapse was sent.** It said the session "was told" about the lapse. When no session had been sent the lapse yet, that was false. The card now records, when Edwin overturns the lapse, whether the lapse message had gone to a session and to which. The message says the lapse was sent to you, to an earlier session, or to no session. A test covers each.

## Files it touches
- `src/project_os_cockpit/server.py` (comment), `src/project_os_cockpit/cards.py`.
- `tests/test_card_lapse.py`.
- TST-0113 and the FEAT-0178 Review table.

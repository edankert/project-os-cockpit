---
type: "[[task]]"
id: TASK-0782
aliases: ["TASK-0782"]
title: "A card with an assumption lapses into it after 24 hours unanswered; prompts, destructive cards and reserved judgments never lapse"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D2 (recorded as a reading); FEAT-0076's lapse rule"]
parent: "[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"
effort: "M"
due: ""
depends: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]"]
blocks: ["[[TASK-0783-A-Lapsed-Card-Is-Listed-And-Can-Be-Overturned]]"]
related: ["[[FEAT-0076-Escalation-With-Defaults]]", "[[REQ-0026-Only-Human-Owned-Transitions]]"]
tests: []
---

# A card with an assumption lapses into it after 24 hours unanswered; prompts, destructive cards and reserved judgments never lapse

A card that carries an assumption and stays unanswered for 24 hours closes as lapsed. Its note records the assumption that was taken, and the session that asked is told. Anything Edwin must decide himself never lapses.

**This lapse rests on a reading Edwin has not confirmed.** His answer to D2 was "go with the suggestion", and DES-0018 never named one. DES-0018 records the 24-hour lapse into the stated assumption as the option its wording leaned toward. The lapse ships behind that caveat:

- it is built and switched on, behind one constant that turns it off;
- the change note and every lapse's Decision record line say it rests on D2 as a reading;
- FEAT-0178 asks Edwin once to confirm D2 when this task starts, and cannot reach `done` until he has confirmed it or chosen otherwise. If he chooses "stays open until answered", the constant turns the lapse off.

## Definition of Done
- [ ] A card with an assumption, unanswered 24 hours after it was filed, closes as `lapsed`. The 24 hours come from `escalation.DEFAULT_POLICY["question"]`, not a second constant.
- [ ] Its note gains a Decision record line naming the assumption, the word "lapsed", and that the lapse rests on D2 as a reading.
- [ ] The session that asked, or the next one, receives the assumption as its answer, marked as a lapse (TASK-0764's path).
- [ ] These never lapse: a permission prompt (not a card; escalation's `permission` policy already alarms), a card marked `destructive`, a card marked `reserved`, and any `accept` card, because it asks for a human-owned transition (REQ-0026).
- [ ] A card put away with Later still counts its 24 hours from when it was filed. (Assumption; written here so it can be disputed.)
- [ ] The sweep runs when the cards are served and on a timer, so a lapse happens without the window open.
- [ ] One constant turns the lapse off, and a test proves that with it off nothing lapses.
- [ ] `tests/test_card_lapse.py` covers each line.

## Files it touches
- `src/project_os_cockpit/card_lapse.py` (new): the sweep.
- `src/project_os_cockpit/escalation.py`: read its policy. Change it only if a `card` kind is needed.
- `src/project_os_cockpit/server.py`: call the sweep from `_serve_cards` and from a timer.
- `src/project_os_cockpit/cards.py`: only if `finish` needs the lapse fields.
- `tests/test_card_lapse.py` (new).

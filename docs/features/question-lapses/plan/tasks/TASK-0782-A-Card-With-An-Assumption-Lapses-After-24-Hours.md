---
type: "[[task]]"
id: TASK-0782
aliases: ["TASK-0782"]
title: "A card with an assumption lapses into it after 24 hours unanswered; prompts, destructive cards and reserved judgments never lapse"
status: done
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
tests: ["[[TST-0113-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
---

# A card with an assumption lapses into it after 24 hours unanswered; prompts, destructive cards and reserved judgments never lapse

A card that carries an assumption and stays unanswered for 24 hours closes as lapsed. Its note records the assumption that was taken, and the session that asked is told. Anything Edwin must decide himself never lapses.

**D2 is confirmed.** Edwin's first answer was "go with the suggestion", and DES-0018 named no suggestion; the reading below was written down and he confirmed it on 2026-10-29 ("yes"). Until then it shipped behind this caveat:

- it is built and switched on, behind one constant that turns it off;
- the change note and every lapse's Decision record line say it rests on D2 as a reading;
- FEAT-0178 asks Edwin once to confirm D2 when this task starts, and cannot reach `done` until he has confirmed it or chosen otherwise. If he chooses "stays open until answered", the constant turns the lapse off. **Done:** asked once; confirmed 2026-10-29.

## Definition of Done
- [x] A card with an assumption, unanswered 24 hours after it was filed, closes as `lapsed`. The 24 hours come from `escalation.DEFAULT_POLICY["question"]`, not a second constant.
- [x] Its note gains a Decision record line naming the assumption, the word "lapsed", and that the lapse rests on D2 as a reading.
- [x] The session that asked, or the next one, receives the assumption as its answer, marked as a lapse (TASK-0764's path). **Open:** the lapse goes through `after_card_answer`, so a live session gets it now and a card whose session has ended is marked `delivery: waiting`. It reaches the next session only once TASK-0764 delivers waiting cards; this box stays unticked until then. **Done at merge (2026-10-29):** `CardStore.deliveries` now takes a lapsed card, so a lapse whose session ended goes to the next session started in the project, which is told the card was an earlier session's (`test_a_lapse_whose_session_ended_reaches_the_next_session`). Narrowing the filter back to answered cards fails it.
- [x] These never lapse: a permission prompt (not a card; escalation's `permission` policy already alarms), a card marked `destructive`, a card marked `reserved`, and any `accept` card, because it asks for a human-owned transition (REQ-0026).
- [x] A card put away with Later still counts its 24 hours from when it was filed. (Assumption; written here so it can be disputed.)
- [x] The sweep runs when the cards are served and on a timer, so a lapse happens without the window open.
- [x] One constant turns the lapse off, and a test proves that with it off nothing lapses.
- [x] `tests/test_card_lapse.py` covers each line.

## Files it touches
- `src/project_os_cockpit/card_lapse.py` (new): the sweep.
- `src/project_os_cockpit/escalation.py`: read its policy. Change it only if a `card` kind is needed.
- `src/project_os_cockpit/server.py`: call the sweep from `_serve_cards` and from a timer.
- `src/project_os_cockpit/cards.py`: only if `finish` needs the lapse fields.
- `tests/test_card_lapse.py` (new).

## Notes

- **Delivery decision (signed or not).** `after_card_answer` sends only signed answers, because a delivery types a prompt into a Claude session. A lapse is the cockpit's own act, so the sweep calls it with `signed=True`. The text typed is fixed wording with two IDs (see below), it goes only to the session the card was filed under, and it says it is not an answer from Edwin. **Closed by the main session at merge (2026-10-29):** an unsigned agent could name another session in `session_id` and put words in its assumption, and 24 hours later the cockpit would type them into that session. The lapse's message now carries only the card's ID and its note's ID in fixed wording; the session reads the assumption in the note. `test_a_lapse_is_told_to_the_session_that_asked_as_a_lapse` asserts the assumption is not in the delivered prompt.
- **Which kinds lapse.** Only a kind whose `escalation.DEFAULT_POLICY` line has a timeout and a default, which is `question` alone (and a kind with no module, which is a question). `edit`, `checks`, `design`, `widget` and `triage` have no policy line, so they never lapse. A card with several parts lapses on its card-level assumption only.
- **Where TASK-0764 plugs in.** Its query for waiting deliveries reads `delivery.state == "waiting"`. A lapsed card carries `lapse.delivery_text`, and `cards.delivery_text` returns it for a lapsed card with no answer, so TASK-0764 sends it unchanged.
- **The ask-Edwin item** (FEAT-0178, open question 1) is the main session's. Not done here.

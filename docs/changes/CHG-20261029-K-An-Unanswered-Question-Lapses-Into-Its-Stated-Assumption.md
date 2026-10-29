---
type: "[[change]]"
id: CHG-20261029-K-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption
title: "A question left unanswered for 24 hours now lapses into the assumption the agent stated; Edwin confirmed this reading of D2"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0782-A-Card-With-An-Assumption-Lapses-After-24-Hours]]", "[[TASK-0783-A-Lapsed-Card-Is-Listed-And-Can-Be-Overturned]]"]
commit: "06f54a6"
pr: ""
impacts: ["src/project_os_cockpit/card_lapse.py", "src/project_os_cockpit/cards.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/answer-bar.ts", "desktop/src/renderer/renderer.ts", "tests/test_card_lapse.py", "desktop/tests/answer-bar.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[FEAT-0076-Escalation-With-Defaults]]", "[[TST-0113-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
---

# A question unanswered for 24 hours lapses into its stated assumption

## Summary

A card that an agent filed with an assumption, and that Edwin has not answered for 24 hours, now closes as lapsed. The note gets a Decision record line saying so, and the session that asked is told to go on with its assumption. Edwin sees the lapse on the bar's quiet line and can overturn it with a normal answer.

**D2 is confirmed.** Edwin's first answer was "go with the suggestion", and DES-0018 named no suggestion; the reading below was written down and he confirmed it on 2026-10-29 ("yes"). One constant, `LAPSE_ENABLED` in `card_lapse.py`, turns the whole lapse off.

## What changed

- A card lapses 24 hours after it was filed. The 24 hours are `escalation.DEFAULT_POLICY["question"]`, not a second number. Putting a card away with Later does not restart them.
- These never lapse: a card with no assumption, a permission prompt, an `accept` card (it asks for a human-owned transition), a card marked `destructive`, a card marked `reserved`.
- The check runs whenever the cards are served and every 60 seconds, so it happens with the window closed.
- The Decision record line is headed "Lapsed unanswered", written by `cockpit`, and says the lapse follows D2, confirmed on 2026-10-29.
- The lapse is delivered through the same path as an answer. It is the cockpit's own act, so it is sent even though no shell secret signed it. The text typed into the session is fixed wording with the card's ID and its note's ID only; it never carries the card's title or assumption, because those are an unsigned agent's words and the card can name any session. The session reads the assumption in the note. The text says it is not an answer from Edwin.
- `GET /api/cockpit/cards` gains `lapsed`: lapsed cards with no answer since. The quiet line shows "N lapsed into the agent's assumption" and opens them.
- A lapsed card is answered like any card, except Later. The answer is a second line, "Answered after the question lapsed", and the lapse stays above it.

## Verification

`tests/test_card_lapse.py` (19 tests, injected clock) and three tests in `desktop/tests/answer-bar.test.mjs`. Each exclusion and the off switch were removed one at a time and each removal failed a test. The walk is TST-0113.

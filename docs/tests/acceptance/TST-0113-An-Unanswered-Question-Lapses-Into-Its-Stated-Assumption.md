---
type: "[[test]]"
id: TST-0113
aliases: ["TST-0113"]
title: "A question unanswered for 24 hours lapses into its stated assumption; a prompt, a destructive card and a reserved judgment stay open; a lapse can be overturned"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "The bar above the terminal, and the note the card is about"
command: ""
last_verified: ""
covers: ["[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
issues: []
tasks: ["[[TASK-0782-A-Card-With-An-Assumption-Lapses-After-24-Hours]]", "[[TASK-0783-A-Lapsed-Card-Is-Listed-And-Can-Be-Overturned]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[FEAT-0076-Escalation-With-Defaults]]", "[[REQ-0026-Only-Human-Owned-Transitions]]"]
area: ""
after: []
tags: [test, acceptance, cards, lapse, escalation]
---

# A question unanswered for 24 hours lapses into its stated assumption

## Purpose

Confirms the four lines FEAT-0178 promises. The lapse follows DES-0018 D2, which Edwin confirmed on 2026-10-29. `LAPSE_ENABLED` in `src/project_os_cockpit/card_lapse.py` still turns it off.

## Setup

- A cockpit sidecar on a build with FEAT-0178, and a project with a note, such as REQ-0109.
- A Claude session running in the project's cockpit terminal.
- The clock: a real walk waits 24 hours. To see it sooner, file the cards, stop the sidecar, and in `.cockpit/cards.json` change each card's `created` to a time more than 24 hours ago, then start the sidecar again. Do this only on a test project.
- Four cards filed with `cockpit ask`, all about the same note: A has an assumption; B has none; C is marked `--destructive`; D is marked `--reserved`. An `accept` card is not part of this walk: the note REQ-0109 is `active`, which the `accept` kind refuses, and that an `accept` card never lapses is covered by the unit test `test_an_accept_card_never_lapses_even_if_the_policy_gave_it_a_default`.
- A second card, F, about the same note with an assumption, filed by a session that you then end (step 6).

## Steps

1. File A to D. Read the bar: all four wait.
2. Make them more than 24 hours old (see Setup) and open the bar, or wait for the sidecar's one-minute check.
3. Read the note's Decision record, then the bar's quiet line.
4. Open the lapsed card from the quiet line. Read it, then press Esc (or click Back). The quiet line is back. Open it again and answer it with Reply and some words.
5. Read the note's Decision record again, and the session's terminal.
6. File F from a Claude session as above, then end that session. Age F as in step 2 and let it lapse. Start a new Claude session in the project and read its first prompt.

## Expect

- Step 2: only A leaves the bar. B, C and D are still waiting: a question with no assumption, a destructive card and a reserved judgment never lapse.
- Step 3: the note has a new line under Decision record headed "Lapsed unanswered", dated, by `cockpit`. It names A's assumption, says no answer came in 24 hours, and says the lapse follows D2, confirmed on 2026-10-29. Once nothing else waits, the quiet line says "1 lapsed into the agent's assumption".
- Step 4: the card shows the assumption and that the lapse stays on the record. Later is not offered. Esc and Back both return to the quiet line. If a new question is asked while the lapsed card is open, it appears at once and the lapsed card is counted beside it.
- Step 5: a second line, "Answered after the question lapsed", sits beneath the lapse and the lapse is still there. The session that asked was told of the lapse in step 2 ("No answer came in 24 hours to card … so it lapsed into the assumption the agent stated with it … not an answer from Edwin"). It does not contain the assumption's words; the session reads them in the note. It is told the answer in step 4, with a sentence that the answer replaces the assumption the card lapsed into, "which was sent to you". A permission prompt raised at any point stays open: it is not a card and is never lapsed.
- Step 6: the new session's first prompt begins "An earlier session in this project filed this card." and then says the card lapsed, with no "your card".

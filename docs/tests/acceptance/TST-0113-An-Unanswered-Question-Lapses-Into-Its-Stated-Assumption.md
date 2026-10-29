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

## Agent pre-walk, 2026-10-29

This is an agent's walk in the live harness (`desktop/harness/live-harness.html` in a hidden Electron window, against a sidecar on a copy of this repo's notes), not Edwin's walk. It marks nothing: the status, `last_verified` and the release ledger are unchanged.

REQ-0109 is not a note in this project, so the cards were about REQ-0036. Cards A to D and F were filed with `cockpit ask`. No real Claude session ran: sessions were stood in for by posting SessionStart and SessionEnd to `/api/agent-hook`, and what a session is told was read from `GET /api/cockpit/deliveries`. Cards were aged by setting `created` in `.cockpit/cards.json` with the sidecar stopped, as Setup describes.

All six steps walked, two of them with stand-in sessions, and all six passed. The permission-prompt part of step 5 is not walkable in the harness.

| Step | Walked | Result | What was seen |
| --- | --- | --- | --- |
| 1 | Yes | Pass | Four cards waited, "1 of 4". A showed "If you do not answer: Keep the SSH transport as written". |
| 2 | Yes | Pass | Only A lapsed when the sidecar started again. B, C and D were still open, and the bar showed B, "1 of 3", with "1 more lapsed into the agent's assumption". |
| 3 | Yes | Pass | REQ-0036 gained "Lapsed unanswered, asked by agent:claude — 2026-10-29 (cockpit)", then "→ Lapsed: no answer in 24 hours, so the agent went on with its stated assumption: Keep the SSH transport as written", then "This lapse follows DES-0018 D2, which Edwin confirmed on 2026-10-29." After B, C and D were declined, the quiet line said "1 lapsed into the agent's assumption". |
| 4 | Yes | Pass | The card read "No answer came in 24 hours, so the agent went on with: Keep the SSH transport as written. Answer to overturn it; the lapse stays on the record." It offered no Later. Esc and Back each returned to the quiet line. A card asked while the lapsed card was open appeared at once, with "1 more lapsed into the agent's assumption" beside it. Reply with words was sent. |
| 5 | Yes, with a stand-in session; the prompt part is not walkable | Pass | "Answered after the question lapsed, asked by agent:claude — 2026-10-29 (user:edwin)" was added below the lapse, ending "The lapse above, into "Keep the SSH transport as written", stays on the record." The lapse was still there. The asking session was given, at the lapse, "No answer came in 24 hours to card 690fd81b704c … so it lapsed into the assumption the agent stated with it … This is not an answer from Edwin", with none of the assumption's words. At the answer it was given "… It replaces the assumption your card lapsed into, which was sent to you." |
| 6 | Yes, with stand-in sessions | Pass | F was filed from one session, which then ended; F lapsed; a new session started. Its prompt for F began "An earlier session in this project filed this card." and said the card lapsed, with no "your card". It was the last of seven prompts waiting, not the first. The walk's sidecar restarts had left earlier answers that no terminal claimed; in Edwin's walk a live session takes each as it comes. |

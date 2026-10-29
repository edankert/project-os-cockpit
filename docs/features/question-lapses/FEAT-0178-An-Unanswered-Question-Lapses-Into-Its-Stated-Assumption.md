---
type: "[[feature]]"
id: FEAT-0178
aliases: ["FEAT-0178"]
title: "An agent's question unanswered for 24 hours lapses into the assumption the agent stated; a permission prompt, anything destructive and a judgment reserved for Edwin never lapse"
status: review
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-10-29"
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D2 ('Edwin, 2026-10-29: go with the suggestion', recorded as a reading to confirm)"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "An agent's question that Edwin leaves unanswered for 24 hours proceeds on the assumption the agent stated with it. That assumption is written where the answer would have gone, marked as a lapse, and shown to Edwin. A permission prompt, anything destructive and any judgment reserved for Edwin never lapse; they wait."
requirements: []
tasks:
  - "[[TASK-0782-A-Card-With-An-Assumption-Lapses-After-24-Hours]]"
  - "[[TASK-0783-A-Lapsed-Card-Is-Listed-And-Can-Be-Overturned]]"
  - "[[TASK-0788-The-Reviews-Findings-On-The-Question-Lapse-Are-Fixed]]"
  - "[[TASK-0797-What-The-Second-Review-Noticed-Is-Fixed]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_round: "2"
review_response: "All eleven findings are fixed in TASK-0788: the lapsed view can be left and never hides a new question, the lapsed count shows beside a card, the message and the criterion say what is built, an overturn says it replaces the assumption, a failed write is logged once and never undoes an answer, the timer is per server, S4 says the agent marks the card, and the walk is runnable."
review_response_date: 2026-10-29
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0076-Escalation-With-Defaults]]"
  - "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
---

# An unanswered question lapses into its stated assumption

## Goal

An agent's question that Edwin leaves unanswered for 24 hours does not stall the work. It proceeds on the assumption the agent stated, which is written where the answer would have gone and marked as a lapse. Anything Edwin must decide himself never lapses.

## Scope

- A card filed with `cockpit ask` may carry an assumption. Without one, it cannot lapse.
- After 24 hours unanswered, the card closes as lapsed. A Decision record line says the question lapsed and which assumption was taken, and the session that asked (or the next one) is told.
- A lapsed card is listed for Edwin, so he can overturn it with a normal answer.
- **Never lapse:** a permission prompt and an `accept` card always. Anything destructive or irreversible, and any judgment reserved for Edwin under REQ-0026 (a human-owned transition, an acceptance, a verdict), never lapses **when the asking agent marks the card** `--destructive` or `--reserved`. The cockpit does not read the question to decide; see the known limits.
- Reuse FEAT-0076's rule. It defines the 24 hours and the "assumption written where the answer would have gone", and nothing applies it today.

## Acceptance

- A question with an assumption, unanswered for 24 hours, closes as lapsed; its note gains a Decision record line naming the assumption and the word "lapsed".
- The session that asked, or the next one, is told that the card lapsed, with the card's ID and the note's ID, in fixed wording that says it is not an answer from Edwin. It reads the assumption in the note's Decision record. The assumption is not typed into the session: it is an unsigned agent's words, and a card can name any session.
- A permission prompt, a card marked destructive or reserved, and an `accept` card are still open after 24 hours. A plain question that happens to ask for an acceptance is not recognised; the agent must mark it (known limits).
- A lapsed card can be answered afterwards, and the new answer is recorded beside the lapse rather than erasing it.

## Findings

- [[FEAT-0076-Escalation-With-Defaults]] (done, PHASE-027) set per-kind timeouts and the assumption rule for the review queue. Whether its code can run on cards, or only its rule carries over, is for the build to find.

## Known limits

- **The agent must mark a card that asks for something reserved.** A question that asks Edwin to accept a requirement or make a human-owned move lapses into its assumption unless the agent filed it with `--reserved` or `--destructive`. `escalation.RESERVES_JUDGMENT` is empty, and the cockpit does not try to classify question text. `cockpit ask --help` says this under `--assume`.
- **The lapsed view is only for the quiet bar.** A lapsed card is opened from the quiet line when nothing else waits; while another card is on screen the bar shows a count of the lapsed ones.

## Review

Two reviewers read commit 06f54a6 (and the delivery changes of 78ac0a3) from the notes and the diff, on 2026-10-29. TASK-0788 fixed every finding.

| # | Claim | Verdict | What was done |
|---|-------|---------|---------------|
| 1 | The lapsed view has no way out and can hide a new question | Confirmed | A Back button and Esc leave it; switching project leaves it; an open card is never hidden behind it. Wiring tests for each. |
| 2 | The lapsed count shows only on the quiet line | Confirmed | A card on screen shows "N more lapsed into the agent's assumption". |
| 3 | Criterion 2 says the session "receives the assumption"; the code sends only IDs | Confirmed | Criterion reworded to what is built and why. |
| 4 | The message to a later session contradicts itself | Confirmed | One wording with no "your card"; the later session still gets the "earlier session" lead. Both tested. |
| 5 | Overturning a lapse sends the plain "Edwin answered" prompt | Confirmed | The prompt now says the answer replaces the assumption the card lapsed into. Tested for the asking and a later session. |
| 6 | The rollback ignores an answer given meanwhile | Confirmed | `CardStore.revert_lapse` reverts only a card with no answer. Tested. |
| 7 | An unwritable note is retried every minute with no sign why | Confirmed | The failure is recorded on the card (`lapse_error`) and logged once. Tested. |
| 8 | Every handler starts a lapse timer that is never stopped | Confirmed | The timer starts in `DocsServer.run` and stops with the server. Tested. |
| 9 | S4 holds only when the agent marks the card | Confirmed | S4 reworded, known limit written, `cockpit ask --help` says so. |
| 10 | TST-0113 step 1 files an `accept` card on an `active` note | Confirmed | Card E dropped from the walk (the unit test covers it); a step for an ended session added. |
| 11 | The note says `backlog` with code shipped | Confirmed | Now `doing`. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All eleven findings are fixed: the lapsed view has a way out, the count shows beside a card, the messages read right to any session, the rollback spares an answer given meanwhile, a failed write is logged once, and the timer starts once per server.

Noticed, not findings: a comment named `CockpitServer` for `DocsServer`; TST-0113 step 6 ended the session before filing the card; the overturn message said the session "was told" of the lapse even when no session had been. These are fixed in TASK-0797.

## Open questions

- **Confirm D2 before building.** Edwin's answer was "go with the suggestion", and the note never named one. DES-0018 records the reading above: lapse after 24 hours into the stated assumption, never for prompts, destructive actions or reserved judgments. Edwin accepted round 3 without objecting, but the note keeps it as a reading, so this feature asks him once before it starts. **Confirmed 2026-10-29:** Edwin answered "yes" to the reading.
- Where is the lapse shown: the History page's digest, the overview, or both?

## Tasks

TASK-0782 and TASK-0783; the order is in `plan/PLAN.md`. The lapse ships behind D2's caveat, which each task states: built behind one constant that turns it off, and this feature does not reach `done` until Edwin confirms D2.

## Decision record

> [!note] Accepted at review — 2026-10-29 (user:edwin)
> Answered in the bar, asked by agent:claude: Accept FEAT-0178 at review: An agent's question unanswered for 24 hours lapses into the assumption the agent stated; a permission prompt, anything destructive and a judgment reserved for Edwin never lapse

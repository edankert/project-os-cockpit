---
type: "[[feature]]"
id: FEAT-0178
aliases: ["FEAT-0178"]
title: "An agent's question unanswered for 24 hours lapses into the assumption the agent stated; a permission prompt, anything destructive and a judgment reserved for Edwin never lapse"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D2 ('Edwin, 2026-10-29: go with the suggestion', recorded as a reading to confirm)"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "An agent's question that Edwin leaves unanswered for 24 hours proceeds on the assumption the agent stated with it. That assumption is written where the answer would have gone, marked as a lapse, and shown to Edwin. A permission prompt, anything destructive and any judgment reserved for Edwin never lapse; they wait."
requirements: []
tasks:
  - "[[TASK-0782-A-Card-With-An-Assumption-Lapses-After-24-Hours]]"
  - "[[TASK-0783-A-Lapsed-Card-Is-Listed-And-Can-Be-Overturned]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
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
- **Never lapse:** a permission prompt, anything destructive or irreversible, and any judgment reserved for Edwin under REQ-0026 (a human-owned transition, an acceptance, a verdict).
- Reuse FEAT-0076's rule. It defines the 24 hours and the "assumption written where the answer would have gone", and nothing applies it today.

## Acceptance

- A question with an assumption, unanswered for 24 hours, closes as lapsed; its note gains a Decision record line naming the assumption and the word "lapsed".
- The session that asked, or the next one, receives the assumption as its answer, marked as a lapse.
- A permission prompt, a card marked destructive, and a card asking for a human-owned transition are still open after 24 hours.
- A lapsed card can be answered afterwards, and the new answer is recorded beside the lapse rather than erasing it.

## Findings

- [[FEAT-0076-Escalation-With-Defaults]] (done, PHASE-027) set per-kind timeouts and the assumption rule for the review queue. Whether its code can run on cards, or only its rule carries over, is for the build to find.

## Open questions

- **Confirm D2 before building.** Edwin's answer was "go with the suggestion", and the note never named one. DES-0018 records the reading above: lapse after 24 hours into the stated assumption, never for prompts, destructive actions or reserved judgments. Edwin accepted round 3 without objecting, but the note keeps it as a reading, so this feature asks him once before it starts. **Confirmed 2026-10-29:** Edwin answered "yes" to the reading.
- Where is the lapse shown: the History page's digest, the overview, or both?

## Tasks

TASK-0782 and TASK-0783; the order is in `plan/PLAN.md`. The lapse ships behind D2's caveat, which each task states: built behind one constant that turns it off, and this feature does not reach `done` until Edwin confirms D2.

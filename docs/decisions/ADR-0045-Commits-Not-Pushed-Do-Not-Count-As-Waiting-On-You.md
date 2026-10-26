---
type: "[[adr]]"
id: ADR-0045
aliases: ["ADR-0045"]
title: "Commits not pushed are shown on the project card and the overview's commits section, and no longer count as waiting on you"
status: accepted
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source:
  - "Edwin 2026-10-26, answering FEAT-0165 open question 1: 'amend ADR-0044, retire the band tests, and start TASK-0702'"
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], 'The top bar': the overview's badge for commits not pushed is removed"
decision: "Commits not pushed leave the waiting list and the badges. They are no longer in ADR-0044's Whole project group. The count is shown on the project card's health line and in the overview's 'Since the last push' section, next to the Push button. The obligations payload still serves the count, marked as not counting, so ADR-0027's rule that unpushed work is identified to a person still holds."
context: "ADR-0044 decision 5 puts pushes in a Whole project group that always counts. DES-0017, accepted on 2026-10-26, removes the overview's push badge because it drew a count of commits in the same red as the decisions waiting on Edwin. On 2026-10-26 that badge read 23 or 25, the largest number on the top bar, and none of it was a decision."
alternatives:
  - "Keep pushes counted and drop the line from DES-0017. Rejected: the badge would stay the largest red number on the screen while asking for no judgement."
  - "Drop unpushed work from the obligations payload entirely. Rejected: ADR-0027 admitted it so that work nobody pushed is clearly identified, and the project card and the commits section read it from there."
consequences:
  - "Amends ADR-0044 decision 5 only: the Whole project group keeps ADRs without a phase, decisions whose subject has no phase, and triage issues. The rest of ADR-0044 stands."
  - "ADR-0027 stands: unpushed work is still a registry item with a noun and a verb. It is served marked as not counting, the same way a resting decision is served."
  - "badges_payload no longer counts commits not pushed, and the overview's page icon carries no badge. counts_by_kind must still equal the counted owed items."
  - "The Push action is unchanged: a person clicks it, the cockpit never pushes by itself, and a deploy remote is still refused (ADR-0022)."
amends: "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"
supersedes: ""
superseded: ""
related: ["[[ADR-0027-The-Registry-Counts-What-Needs-A-Person]]", "[[ADR-0022-Whether-A-Delegate-May-Push]]", "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
---

# Commits not pushed no longer count as waiting on you

## Context

ADR-0044 decision 5 puts pushes in a Whole project group that always counts. The overview's page icon therefore carries a red badge for commits not pushed, drawn in the same red as the decisions waiting on Edwin. On 2026-10-26 it read 23 and then 25, the largest number on the top bar. None of it asked for a judgement.

[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], accepted the same day, removes that badge. It shows the count in two places instead: on the project card's health line, and in the overview's "Since the last push" section beside the Push button. [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]] raised the conflict with ADR-0044 as its open question 1.

## Options

1. **Pushes leave the badges and stay in the payload (chosen).** The count stays on screen in the two places DES-0017 draws it. ADR-0027's rule that unpushed work is identified still holds.
2. **Keep pushes counted.** DES-0017 would lose that line. The largest red number on the screen would keep asking for no judgement.

## Decision

Option 1, chosen by Edwin on 2026-10-26.

1. **Commits not pushed are not waiting on you.** They are no longer in ADR-0044's Whole project group. They add nothing to any badge or to the left pane's total.
2. **They are still served.** The obligations payload keeps the unpushed count, marked as not counting. The project card and the overview's commits section read it from there.
3. **Where they are shown.** The project card's health line ("25 not pushed") and the overview's "Since the last push" section, with the Push button.
4. **The rest of ADR-0044 stands.** The Whole project group keeps ADRs without a phase, decisions whose subject has no phase, and triage issues.

## Consequences

- ADR-0044 decision 5 is amended for pushes only.
- [[ADR-0027-The-Registry-Counts-What-Needs-A-Person]] stands. Unpushed work stays a registry item with a noun and a verb, served marked as not counting, the same way a resting decision is served.
- `badges_payload` stops counting unpushed commits ([[TASK-0697]]). The overview's page icon loses its badge ([[TASK-0716]]).
- The Push action is unchanged. A person clicks it, the cockpit never pushes by itself, and a deploy remote is still refused ([[ADR-0022-Whether-A-Delegate-May-Push]]).

## Decision record

> [!note] Accept — 2026-10-26 (user:edwin)
> "amend ADR-0044, retire the band tests, and start TASK-0702", answering FEAT-0165 open question 1 with option (a).

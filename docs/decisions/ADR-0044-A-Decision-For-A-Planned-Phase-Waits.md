---
type: "[[adr]]"
id: ADR-0044
aliases: ["ADR-0044"]
title: "A decision that belongs to a planned phase waits under that phase and leaves the badges, while one for an active phase still counts"
status: accepted
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source:
  - "Edwin 2026-10-25: 'On the now section can we mark the needs you items for each phase, so we can hide away needs you items (decisions) which are not required for the actual current active phase? (review and suggest)'"
  - "Edwin 2026-10-25, choosing option 1: '3. your suggestion'"
decision: "A decision the record owes (approve a requirement, accept a design, decide an ADR, run a manual test) is attributed to the phase its subject belongs to. When every phase it belongs to is planned or deferred, it rests: it leaves the Needs you badges and is shown folded under that phase as 'waiting for a later phase · N'. When any of its phases is active, it counts and is shown on that phase. ADRs without a phase, triage issues and pushes form a Whole project group that always counts. ADR-0028's subject-status rule still applies first."
context: "Needs you mixes decisions for the phase being worked on with decisions for phases nobody has started. Measured 2026-10-25 across your-sudoku, project-os-cockpit, your-trainer and your-health: of 36 owed decisions, 3 belong to the phase being worked on, 12 to other active phases, 17 to phases that are not active, and 4 to no phase. Edwin asked to hide the ones the current phase does not need."
alternatives:
  - "Option 2: count only what belongs to the Now phase, and hide everything else. Rejected: the Now phase follows the session's edits and changes several times a day, so the badge counts would jump with it."
  - "Leave ADR-0028 decision 4 standing and change only the display. Rejected: the badges would still count the 17 decisions nobody can act on yet, which is what Edwin asked to stop."
consequences:
  - "Amends ADR-0028 decision 4, which rejected keying the in-flight rule on phase status. Its evidence still holds, and it is why this rule applies only to planned and deferred phases and only after the subject-status rule."
  - "A phase's status is authored, not a roll-up (ADR-0028 decision 4). Moving a phase from planned to active wakes all of its decisions at once. That is intended: activating a phase is when its decisions become live."
  - "Badge counts fall where planned phases hold decisions; in the 2026-10-25 sample, by up to 17 of 36."
  - "obligations.py gains a phase per owed item and a phase-status test; counts_by_kind must still equal owed_items."
amends: "[[ADR-0028-Work-Has-Three-Phases]]"
supersedes: ""
superseded: ""
related: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]", "[[ADR-0027]]"]
amended_by: ["[[ADR-0045]]"]
---

# A decision for a planned phase waits under that phase

## Context

The Needs you list and its badges count every decision the record owes, wherever it belongs. Edwin asked to mark each one with its phase and hide the ones the current phase does not need.

Measured 2026-10-25 across your-sudoku, project-os-cockpit, your-trainer and your-health. A decision's phase was found through strong links only: its own `phase:`, else `parent:`, `implements:` or `covers:` (and the older `verifies:`, `features:`, `requirements:`), up to three links away. Of 36 owed decisions:

| where it belongs | count |
| --- | --- |
| the phase being worked on | 3 |
| another active phase | 12 |
| a phase that is not active | 17 |
| no phase (all ADRs) | 4 |

None of the 10 triage issues had a phase, by design: ADR-0028 says triage is owed because nobody has read the issue yet. Commits and pushes belong to the whole project.

The measurement's third row counts every phase that is not active, so it may include `done` phases as well as `planned` ones. This decision treats those two differently (Decision, point 4).

**This reverses part of ADR-0028.** Its decision 4 says "the discriminator is the subject's status, not its phase", and lists keying on phase status as a rejected alternative. Its evidence was that a phase's status is authored and is not a roll-up of its children, so an `active` phase can hold `done` features and a `planned` one can too. That evidence stands. This decision therefore runs after ADR-0028's rule, so a `done` feature's requirement stays resting whatever its phase says, and it rests only decisions whose phases are all `planned` or `deferred`.

## Options

1. **Key on phase status (chosen).** A decision for a planned or deferred phase rests and is folded under that phase; one for another active phase counts and shows on that phase's row; ADRs without a phase, triage and pushes form a Whole project group. The counts change only when a phase's status changes, which a person does on purpose.
2. **Key on the Now phase.** Count only what belongs to the phase being worked on and hide the rest. Simpler to explain, but the Now phase follows the session's edits, so the badges would change every time the session touched another phase's ticket.

## Decision

Option 1, chosen by Edwin on 2026-10-25 ("3. your suggestion").

1. **Which decisions.** Approve a requirement, accept a design, decide an ADR, run a manual test: the owed kinds whose subject can belong to a phase.
2. **Their phase.** Found through the strong links listed in Context. A decision whose subject belongs to several phases takes all of them.
3. **Rest.** When every phase a decision belongs to is `planned` or `deferred`, the decision rests: it leaves the badges and is shown folded under the phase as "waiting for a later phase · N".
4. **Count.** When any of its phases is `active`, it counts and is shown on that phase. When its only phases are `done` or `superseded`, it counts and is shown under Whole project, because a closed phase with an owed decision is a record someone should look at.
5. **Whole project.** ADRs without a phase, decisions whose subject has no phase, triage issues and pushes form one group that always counts and is always shown.
6. **Order.** ADR-0028's subject-status rule (decision 3) runs first. This rule can only rest more; it never wakes what that rule rests.

## Consequences

- ADR-0028 decision 4 is amended for the phase-status case only; the rest of ADR-0028 stands.
- Activating a planned phase brings all its decisions onto the badges at once. That is the moment they become actionable.
- `obligations.py` attributes a phase to each owed item and serves it, so the left pane, the overview and the badges read one answer.
- The sidecar still serves resting decisions, marked resting, so a surface can show them folded.

## Decision record

> [!note] Accept — 2026-10-25 (user:edwin)
> "3. your suggestion", answering the planner's proposal of option 1 for marking needs-you items by phase.

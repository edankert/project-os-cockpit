---
type: "[[feature]]"
id: FEAT-0165
aliases: ["FEAT-0165"]
title: "Needs you says which phase each decision is for, and a decision for a planned phase waits under that phase instead of counting on the badges"
status: planned
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source:
  - "Edwin 2026-10-25: 'On the now section can we mark the needs you items for each phase, so we can hide away needs you items (decisions) which are not required for the actual current active phase? (review and suggest)'"
  - "Edwin 2026-10-25: '3. your suggestion'"
goal: "A person reading Needs you sees each decision under the phase it is for. Decisions for a phase nobody has started wait, folded under that phase, and leave the badges; decisions for active phases still count; decisions for the whole project are always in view."
requirements: []
tasks:
  - "[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]"
  - "[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]"
  - "[[TASK-0699-Needs-You-By-Phase-Is-Proved-And-The-Register-Updated]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"
  - "[[ADR-0028-Work-Has-Three-Phases]]"
  - "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
---

# Needs you says which phase a decision is for

Needs you groups its decisions by phase, and a decision for a planned phase stops counting on the badges until that phase starts. The rule is [[ADR-0044-A-Decision-For-A-Planned-Phase-Waits|ADR-0044]], which Edwin chose on 2026-10-25. The acceptance check is [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]].

## As reported

> "On the now section can we mark the needs you items for each phase, so we can hide away needs you items (decisions) which are not required for the actual current active phase? (review and suggest)"
>
> "3. your suggestion"
>
> Edwin, 2026-10-25, in project-os-cockpit. The second quote accepts the rule in ADR-0044, option 1.

## Scope

**In:**

- Each owed decision gets the phase or phases its subject belongs to, by ADR-0044's strong links.
- A decision whose phases are all `planned` or `deferred` rests: it leaves the badges and is shown folded under that phase as "waiting for a later phase · N".
- A decision for an active phase counts. On the overview it shows in the Now phase's Needs you group, or as a count on another active phase's row (FEAT-0164).
- A Whole project group holds ADRs without a phase, decisions with no phase, decisions whose phases are all closed, triage issues and pushes. It always counts and is always shown.
- The left pane's Needs you list uses the same groups.

**Out:**

- Changing which decisions are owed. ADR-0028's rule still decides that; this feature only rests more of them.
- The Now phase as a filter. Edwin chose phase status (ADR-0044, option 1), so the counts do not move with the session.
- Approvals of a permission prompt (FEAT-0159). Those are a session waiting on a person, not a decision of the record; they stay at the top of Needs you.

## Decisions

1. **The rule is ADR-0044, option 1** (Edwin, 2026-10-25: "3. your suggestion").
2. **ADRs follow their phase when they have one** (planner, open to dispute). The proposal said "ADRs carry no phase" and put them in Whole project. In this repo ADRs do carry `phase:` (ADR-0028, ADR-0042, ADR-0043 among them), so an ADR with a phase is treated like any other decision, and only an ADR without one goes to Whole project.
3. **A decision whose phases are all closed counts, under Whole project** (planner, ADR-0044 decision point 4). A `done` phase still owing a decision is a record a person should see.

## Acceptance Criteria

1. Each decision on Needs you and on the overview is shown under the phase it belongs to, or under Whole project.
2. A decision whose phases are all `planned` or `deferred` is not counted on the top-bar badge, the rail badge or the Needs you heading, and is shown folded under that phase as "waiting for a later phase · N".
3. A decision for an active phase is counted. On the overview it is in the Now phase's Needs you group, or counted on that phase's row.
4. ADRs without a phase, decisions with no phase or only closed phases, triage issues and pushes are in a Whole project group that is always shown and always counted.
5. Setting a planned phase to `active` brings its decisions onto the badges at the next refresh.
6. A decision that ADR-0028's rule rests stays resting whatever its phase.
7. `counts_by_kind` still equals the owed items the badges count.

## Findings

- **The rule today** is `ids_in_flight` in `obligations.py`: a requirement or test rests when its subject is terminal, `backlog` or `deferred`, and a requirement whose feature rests rests with it (ADR-0028 decision 3, ISS-0202). `planned` is deliberately not resting there for a feature, because a planned feature is about to be built. ADR-0044 is about a planned **phase**, not a planned feature.
- **The measurement** that motivates the rule (36 decisions in four repos: 3 current phase, 12 other active phases, 17 phases not active, 4 no phase) is in ADR-0044. Its "not active" row includes `done` phases as well as `planned` ones; TASK-0697 measures the split again on the new code.
- **Triage issues have no phase** (0 of 10), by ADR-0028's design. They are in Whole project.

## Impact analysis (2026-10-25)

Checked: [[ADR-0028-Work-Has-Three-Phases|ADR-0028]] (decisions 3 and 4), ADR-0027 (what the registry counts), [[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On|FEAT-0164]], FEAT-0162 and FEAT-0157 (needs-you counts in the strip and in other projects), and the capability register.

1. **ADR-0028 decision 4, direct contradiction.** It rejected keying the in-flight rule on phase status. Resolved by ADR-0044, which Edwin accepted, amending that decision only for planned and deferred phases and running after ADR-0028's rule.
2. **Other projects' counts.** The shell's other-projects count and `/cockpit-needs` read the same badge totals, so they fall too. That is consistent: they count what needs a person.
3. **FEAT-0164.** Its Needs you group and phase rows are where this feature draws. Build FEAT-0164's TASK-0694 first.

No requirement conflicts.

## Risk scan (2026-10-25)

No trigger applies: no dependency, environment variable, path, long-running step or credential. The change lowers badge counts; a regression would hide a decision, so TASK-0697's tests include one that a live decision stays counted.

## Verification

Not started.

## Links

- Phase: [[PHASE-016-The-Overview-Answers-Questions]]
- Rule: [[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]], amending [[ADR-0028-Work-Has-Three-Phases]]
- Acceptance: [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]
- Code: `src/project_os_cockpit/obligations.py` (`ids_in_flight`, `owed_items`, `badges_payload`), `desktop/src/renderer/renderer.ts` (Needs you list, overview)

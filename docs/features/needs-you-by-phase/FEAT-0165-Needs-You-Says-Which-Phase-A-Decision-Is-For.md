---
type: "[[feature]]"
id: FEAT-0165
aliases: ["FEAT-0165"]
title: "Needs you says which phase each decision is for, and a decision for a planned phase waits under that phase instead of counting on the badges"
status: doing
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-27
source:
  - "Edwin 2026-10-25: 'On the now section can we mark the needs you items for each phase, so we can hide away needs you items (decisions) which are not required for the actual current active phase? (review and suggest)'"
  - "Edwin 2026-10-25: '3. your suggestion'"
  - "Edwin 2026-10-26, during the DES-0017 rounds: 'stop counting as suggested in FEAT-0165'"
goal: "A person sees each decision that waits on them under the phase it is for, in the left pane. Decisions for a phase nobody has started wait under that phase and leave the badges; decisions for active phases still count; decisions with no phase sit under a No phase line and count."
requirements: []
tasks:
  - "[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]"
  - "[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]"
  - "[[TASK-0699-Needs-You-By-Phase-Is-Proved-And-The-Register-Updated]]"
  - "[[TASK-0719-The-No-Phase-Line-Has-A-Review-Row-For-Open-Agent-Requests]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
design: "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
  - "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
  - "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"
  - "[[ADR-0028-Work-Has-Three-Phases]]"
  - "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
---

# Needs you says which phase a decision is for

Needs you groups its decisions by phase, and a decision for a planned phase stops counting on the badges until that phase starts. The rule is [[ADR-0044-A-Decision-For-A-Planned-Phase-Waits|ADR-0044]], which Edwin chose on 2026-10-25. The acceptance check is [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]].

**Since 2026-10-26 this feature is part of [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]]'s build, in [[PHASE-045-The-Cockpit-In-Layers|PHASE-045]].** The rule is unchanged. Where the decisions are drawn changed: they sit under their phase in the left pane, which [[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|FEAT-0168]] builds, and no longer in an overview Now phase, because FEAT-0164 is cancelled. DES-0017 also makes two changes to the rule's edges, listed under Decisions 4 and 5. Decision 4 needs Edwin, because it departs from ADR-0044.

## As reported

> "On the now section can we mark the needs you items for each phase, so we can hide away needs you items (decisions) which are not required for the actual current active phase? (review and suggest)"
>
> "3. your suggestion"
>
> Edwin, 2026-10-25, in project-os-cockpit. The second quote accepts the rule in ADR-0044, option 1.

## Scope

**In:**

- Each owed decision gets the phase or phases its subject belongs to, by ADR-0044's strong links.
- A decision whose phases are all `planned` or `deferred` rests. It leaves the badges and the heading's total, and is named in grey on the left pane's folded Planned line, for example "3 waiting, not counted".
- A decision for an active phase counts. It is drawn as one row under that phase in the left pane: a red verb (Approve, Triage, Decide, Accept or Run), the note's ID in its type's colour, and its title.
- Decisions with no phase sit under a "No phase" line after the active phases. That line holds ADRs without a phase, decisions whose subject has no phase, decisions whose phases are all closed, and triage issues. It always counts.
- When the review ledger holds open agent requests (proposals and questions), the No phase line has a Review row naming how many, which opens the review page. Edwin agreed this on 2026-10-27; [[TASK-0719-The-No-Phase-Line-Has-A-Review-Row-For-Open-Agent-Requests|TASK-0719]] builds it.
- The same rows sit under their phase on the other pages' navigators. On the features page that is the features-by-phase tree, so REQ-0032 and REQ-0034 sit under PHASE-029 inside the open Planned line.
- The heading of the waiting list shows the same total as the badges.

**Out:**

- Changing which decisions are owed. ADR-0028's rule still decides that; this feature only rests more of them.
- The Now phase as a filter. Edwin chose phase status (ADR-0044, option 1), so the counts do not move with the session.
- Approvals of a permission prompt (FEAT-0159). Those are a session waiting on a person, not a decision of the record. DES-0017 puts them first in the projects panel, which [[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers|FEAT-0169]] builds.
- The active phase rows themselves, their bars and the Planned and Completed lines. [[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|FEAT-0168]]'s TASK-0709 draws them; this feature puts the waiting rows under them.

## Decisions

1. **The rule is ADR-0044, option 1** (Edwin, 2026-10-25: "3. your suggestion").
2. **ADRs follow their phase when they have one** (planner, open to dispute). The proposal said "ADRs carry no phase" and put them in the Whole project group. In this repo ADRs do carry `phase:` (ADR-0028, ADR-0042, ADR-0043 among them), so an ADR with a phase is treated like any other decision, and only an ADR without one goes to No phase.
3. **A decision whose phases are all closed counts, under No phase** (planner, ADR-0044 decision point 4). A `done` phase still owing a decision is a record a person should see.
4. **Commits not pushed leave the waiting list and the badges** (DES-0017, "The top bar": "The overview's badge for commits not pushed is removed"). The count stays on the overview's commits section and on the project card. **This departs from ADR-0044 decision 5**, which puts pushes in the always-counted Whole project group. Edwin accepted the design, but an accepted ADR is changed only by an amendment he makes, so TASK-0697 waits on his answer for this one point (Open questions, 1).
5. **"Whole project" is called "No phase" and sits after the active phases** (DES-0017, "The left pane, top"). ADR-0044 decision 5 names the group; the name and position change, its contents do not, apart from pushes.
6. **Run, never walk.** A manual acceptance check that waits on Edwin is labelled "Run" (DES-0017).

## Acceptance Criteria

1. Each decision that waits on Edwin is drawn in the left pane under the phase it belongs to, or under No phase, as one row: a red verb, the ID in its type's colour, the title.
2. A decision whose phases are all `planned` or `deferred` is not counted on any page badge, the rail badge or the waiting list's heading. The folded Planned line names how many wait there, in grey, as "N waiting, not counted"; opened, each planned phase lists its waiting rows.
3. A decision for an active phase is counted and sits under that phase.
4. ADRs without a phase, decisions with no phase or only closed phases, and triage issues sit under No phase, after the active phases, and are counted.
5. Commits not pushed are not a waiting row and add nothing to any badge ([[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]], Edwin 2026-10-26).
6. Setting a planned phase to `active` brings its decisions onto the badges at the next refresh.
7. A decision that ADR-0028's rule rests stays resting whatever its phase.
8. `counts_by_kind` still equals the owed items the badges count, and the heading's total equals the sum of the page badges (7 on 2026-10-26: Intent 2, Issues 3, Tests 2).
9. On a navigator page other than the overview, that page's waiting rows sit under their phase in its tree.

## Findings

- **The rule today** is `ids_in_flight` in `obligations.py`: a requirement or test rests when its subject is terminal, `backlog` or `deferred`, and a requirement whose feature rests rests with it (ADR-0028 decision 3, ISS-0202). `planned` is deliberately not resting there for a feature, because a planned feature is about to be built. ADR-0044 is about a planned **phase**, not a planned feature.
- **The measurement** that motivates the rule (36 decisions in four repos: 3 current phase, 12 other active phases, 17 phases not active, 4 no phase) is in ADR-0044. Its "not active" row includes `done` phases as well as `planned` ones; TASK-0697 measures the split again on the new code.
- **Triage issues have no phase** (0 of 10), by ADR-0028's design. They sit under No phase.

## Impact analysis (2026-10-25)

Checked: [[ADR-0028-Work-Has-Three-Phases|ADR-0028]] (decisions 3 and 4), ADR-0027 (what the registry counts), [[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On|FEAT-0164]], FEAT-0162 and FEAT-0157 (needs-you counts in the strip and in other projects), and the capability register.

1. **ADR-0028 decision 4, direct contradiction.** It rejected keying the in-flight rule on phase status. Resolved by ADR-0044, which Edwin accepted, amending that decision only for planned and deferred phases and running after ADR-0028's rule.
2. **Other projects' counts.** The shell's other-projects count and `/cockpit-needs` read the same badge totals, so they fall too. That is consistent: they count what needs a person.
3. **FEAT-0164**, cancelled 2026-10-26. Its role passes to FEAT-0168, whose TASK-0709 draws the phase rows this feature's rows sit under. Build TASK-0709 before TASK-0698.
4. **DES-0017 and ADR-0044 decision 5 disagree about pushes.** Open question 1.
5. **ADR-0025** lets an owed row sit in a leading group and in its structural place. Moving the rows under their phase stays within it. Open question 2.

No requirement conflicts.

## Risk scan (2026-10-25)

No trigger applies: no dependency, environment variable, path, long-running step or credential. The change lowers badge counts; a regression would hide a decision, so TASK-0697's tests include one that a live decision stays counted.

## Open questions

1. **Answered 2026-10-26: (a).** Edwin: "amend ADR-0044, retire the band tests, and start TASK-0702". Recorded as [[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]. The question was: **Do commits not pushed leave the waiting list and the badges?** DES-0017 removes the overview's push badge and has no "Push" verb; ADR-0044 decision 5 keeps pushes in the always-counted group. Options: (a) amend ADR-0044 decision 5 to drop pushes, so the count lives only on the commits section and the project card; (b) keep pushes counted and drop that line from DES-0017. Recommendation: (a), because the design was accepted after a consistency review and the count is still on screen in two places. TASK-0697 builds (a) only once Edwin says so; the rest of TASK-0697 does not wait.
2. **Which navigator pages draw waiting rows under a phase?** DES-0017 describes the features page. The Issues and Tests pages have no phase tree, and triage issues have no phase. Default: a page whose navigator groups by phase draws the rows under each phase; any other page keeps today's leading Needs you group ([[ADR-0025-An-Owed-Row-May-Appear-Twice|ADR-0025]] allows both). TASK-0698 builds the default unless Edwin says otherwise.

## Verification

Built on 2026-10-27 by [[TASK-0697]], [[TASK-0698]], [[TASK-0719]] and [[TASK-0699]]. The feature stays `doing` until Edwin walks [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]] (now `active`) and the independent review is done. Each criterion and its proof:

1. **Met.** Each counted decision is drawn under its phase or under No phase, one row: the red verb, the typed ID, the title. `desktop/tests/phase-list.test.mjs`, "what waits on you sits under its active phase…" and "a counted item with no active phase sits on the No phase line…" ([[TASK-0698]]).
2. **Met.** A decision whose phases are all `planned` or `deferred` rests and is on no badge (`tests/test_decision_phases.py`, [[TASK-0697]]). The folded Planned line says "N waiting, not counted" in grey, and opened lists each planned phase's rows in grey (`phase-list.test.mjs`, "a planned phase lists its resting items in grey…", [[TASK-0698]]). The rail badge and the strip's count read the same total.
3. **Met.** A decision for an active phase counts and is drawn under that phase: `test_decision_phases.py` and `phase-list.test.mjs`.
4. **Met.** ADRs without a phase, decisions with only closed phases and triage issues count under `none` (`test_decision_phases.py`) and are drawn on the No phase line after the active phases (`phase-list.test.mjs`). The review ledger's open entries join them as one Review row (`tests/test_agent_requests_row.py`, [[TASK-0719]]).
5. **Met.** Commits not pushed are served in `not_counted` and add nothing to a badge ([[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You|ADR-0045]]; `tests/test_view_landings.py`, [[TASK-0697]]).
6. **Met by the record; TST-0101 step 4 walks it.** The rule reads each phase's status at every walk, and the renderer redraws when the obligations change. On a scratch copy of this repo with PHASE-029 set `active`, REQ-0032 and REQ-0034 counted and the Features badge went from 0 to 2 (2026-10-27).
7. **Met.** ADR-0028's rule runs first: `test_decision_phases.py`, "a note rested by both rules".
8. **Met, with a different composition.** `counts_by_kind` equals the counted rows, and the heading's total is the badges' total (`phase-list.test.mjs`, "the heading shows the badges' total…"). This repo's total on 2026-10-27 is 7, the number named, made of Intent 2, Issues 3 and the overview's 2 agent requests. DES-0017's two Tests rows cannot be reproduced from the record; [[CHG-20261027-A-Decision-For-A-Planned-Phase-Stops-Counting-And-Commits-Not-Pushed-Leave-The-Badges]] has the measurement.
9. **Met on the features page.** Its waiting rows sit at the top of their phase's group, verb first, and are not listed again in the Quiet group (`tests/test_needs_you_by_phase.py`, `desktop/tests/needs-you-by-phase.test.mjs`). The features tree has no Planned line, so REQ-0032 and REQ-0034 sit in PHASE-029's own group; DES-0017 also says the page keeps today's navigator. Every other page keeps its leading Needs you group, open question 2's default.

The change notes: [[CHG-20261027-A-Decision-For-A-Planned-Phase-Stops-Counting-And-Commits-Not-Pushed-Leave-The-Badges]], [[CHG-20261027-What-Waits-On-You-Sits-Under-Its-Phase]], [[CHG-20261027-The-Open-Agent-Requests-Wait-On-You-Under-No-Phase]] and [[CHG-20261027-Needs-You-By-Phase-Is-Built]].

## Links

- Phase: [[PHASE-045-The-Cockpit-In-Layers]], moved from [[PHASE-016-The-Overview-Answers-Questions]] on 2026-10-26
- Rule: [[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]], amending [[ADR-0028-Work-Has-Three-Phases]], and amended for pushes by [[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]
- Acceptance: [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]
- Design: [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]
- Code: `src/project_os_cockpit/obligations.py` (`ids_in_flight`, `owed_items`, `badges_payload`), `desktop/src/renderer/renderer.ts` (the left pane's `#ws-attention` panel, the navigator trees, the badges)

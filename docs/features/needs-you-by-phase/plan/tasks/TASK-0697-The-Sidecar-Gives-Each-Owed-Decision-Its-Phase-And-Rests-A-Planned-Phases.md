---
type: "[[task]]"
id: TASK-0697
aliases: ["TASK-0697"]
title: "The sidecar gives each owed decision its phase, and rests the decisions whose phases are all planned"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-27
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"]
parent: "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]", "[[TASK-0716-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]]"]
related: ["[[ADR-0028-Work-Has-Three-Phases]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
tests: ["[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---

# The sidecar gives each owed decision its phase and rests a planned phase's

`obligations.py` applies ADR-0044: each owed decision is given its phases, and one whose phases are all planned or deferred rests. Python only, and depends on no other task. One DoD line, the one about pushes, waits on Edwin's answer to FEAT-0165 open question 1; build the rest without it.

## Definition of Done

- [x] Each owed item of the four decision kinds (approve requirement, accept design, decide ADR, run manual test) carries its phase IDs, found through `phase:`, else `parent:`, `implements:`, `covers:` and the older `verifies:`, `features:`, `requirements:`, up to three links away. *Evidence:* `obligations.phase_ids`, one function the walk and the navigator's row marker both reach through `rest_reason`. It reads `phase:`, else `PHASE_LINK_FIELDS`, three links deep; a `decision` note counts as an ADR. Tests: "the phase is found three links away and not four" and "a decision in two phases counts when one is active".
- [x] ADR-0028's rule runs first, unchanged. After it, an item whose phases are all `planned` or `deferred` is marked resting with the reason "waiting for a later phase". *Evidence:* `obligations.rest_reason` asks ADR-0028's rule, then `phases_wait`. A note rested by both carries ADR-0028's reason ("a requirement ADR-0028 rests stays resting…"); swapping the two order fails that test.
- [x] Each served item carries its group: a phase ID, or `none` (drawn as "No phase") for ADRs and decisions without a phase, decisions whose phases are all closed, and triage issues. *Evidence:* every row of `_walk` carries `phases` and `group` from `phase_group`: the first waiting phase when all wait, else the first `active` one, else `none`. Note-less rows and issues are `none`. Tests: the done-phase, no-phase ADR and triage tests.
- [x] Each served item carries its verb as DES-0017 names it: Approve, Triage, Decide, Accept or Run. A manual acceptance check is "Run"; the word "walk" appears in no label this payload serves. *Evidence:* the registry's verbs, unchanged; "every verb is one of five and nothing says walk" checks the served rows and that "walk" appears nowhere in the payload. Standing-document rows keep their own verbs (Create, Write, Resolve): they are not decisions, and DES-0017's five do not name them.
- [x] Commits not pushed are no longer a counted item in `badges_payload`, and no badge counts them ([[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]; Edwin answered (a) on 2026-10-26). The obligations payload still serves the count, marked as not counting, for the overview's commits section and the project card. *Evidence:* `NoteLessObligation.counts`, False for commits not pushed and, by the same ADR, not deployed; `/api/cockpit/obligations` serves them in `not_counted`. The overview's commits section reads `unpublished_count` from the history payload and the project card reads git, so neither changed. Tests: the two publication tests in `tests/test_view_landings.py`, rewritten, and `test_an_unknown_publication_count_is_not_reported_as_zero`.
- [x] The badge totals (`badges_payload`) leave out resting items; the obligations payload still serves them, marked resting. *Evidence:* `badges_payload` counts the owed rows only and serves `items` (counted and resting, each marked) and `resting`. Test: "the badges leave resting rows out and still serve them", which also checks the tree marks a resting row quiet.
- [x] `counts_by_kind` still equals the counted owed items. *Evidence:* both derive from `_walk`'s owed rows through `_kind_counts`; asserted in the same test.
- [x] Tests: a requirement of a planned phase rests; the same with the phase set active counts; a decision in two phases, one active, counts; a decision of a done phase counts in `none`; an ADR without a phase is in `none`; an ADR with a planned phase rests; a requirement ADR-0028 already rests stays resting; triage is always `none`. A mutation that skips the phase test fails one. *Evidence:* `tests/test_decision_phases.py`, 9 tests. 17 mutations each failed a test, among them the phase test skipped, `planned` or `deferred` not waiting, any phase waiting enough, the rules' order swapped, triage resting, the link depth at 2 or 4, `covers` not followed, pushes or deploys counted again, and the tree ignoring the rule. Four tests that needed an owed requirement from this repo's notes now use `owed_corpus`, which carries its own (REQ-9001 in an active probe phase).
- [x] The 2026-10-25 measurement is re-run on the new code across your-sudoku, project-os-cockpit, your-trainer and your-health, with the counts per group written in the change note, splitting planned from done phases. On this repo the page badges should total 7 (Intent 2, Issues 3, Tests 2), as DES-0017 counted on 2026-10-26; a different total is explained in the change note. *Evidence:* the change note's table. This repo totals 5 (Intent 2, Issues 3), not 7: no test is owed on today's notes, nor on the 2026-10-26 notes under the old code, so DES-0017's two Tests rows cannot be reproduced.
- [x] The capability register's `shell.nav.needs-you` row and the obligations row describe the phase groups and the resting rule, in this task's commit. *Evidence:* dated lines on `shell.nav.needs-you` and `api.read.obligations`, and a log line.

## Steps

- [x] Read `ids_in_flight`, `subject_ids`, `resting_reason`, `owed_items` and `badges_payload`.
- [x] Add the phase attribution as one function used by every caller, the way `ids_in_flight` is one copy.
- [x] Add the group field to the payload; update the docstring that describes the in-flight rule.

## Notes

- `RESTING_STATES` leaves `planned` out for a feature on purpose. Do not add it there: ADR-0044 is about a phase's status, applied as a separate step.

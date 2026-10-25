---
type: "[[task]]"
id: TASK-0697
aliases: ["TASK-0697"]
title: "The sidecar gives each owed decision its phase, and rests the decisions whose phases are all planned"
status: backlog
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"]
parent: "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]"]
related: ["[[ADR-0028-Work-Has-Three-Phases]]"]
tests: ["[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---

# The sidecar gives each owed decision its phase and rests a planned phase's

`obligations.py` applies ADR-0044: each owed decision is given its phases, and one whose phases are all planned or deferred rests. Python only. Needs no answer from Edwin and depends on no other task.

## Definition of Done

- [ ] Each owed item of the four decision kinds (approve requirement, accept design, decide ADR, run manual test) carries its phase IDs, found through `phase:`, else `parent:`, `implements:`, `covers:` and the older `verifies:`, `features:`, `requirements:`, up to three links away.
- [ ] ADR-0028's rule runs first, unchanged. After it, an item whose phases are all `planned` or `deferred` is marked resting with the reason "waiting for a later phase".
- [ ] Each served item carries its group: a phase ID, or `project` for ADRs and decisions without a phase, decisions whose phases are all closed, triage issues and pushes.
- [ ] The badge totals (`badges_payload`) leave out resting items; the obligations payload still serves them, marked resting.
- [ ] `counts_by_kind` still equals the counted owed items.
- [ ] Tests: a requirement of a planned phase rests; the same with the phase set active counts; a decision in two phases, one active, counts; a decision of a done phase counts in `project`; an ADR without a phase is in `project`; an ADR with a planned phase rests; a requirement ADR-0028 already rests stays resting; triage is always `project`. A mutation that skips the phase test fails one.
- [ ] The 2026-10-25 measurement is re-run on the new code across your-sudoku, project-os-cockpit, your-trainer and your-health, with the counts per group written in the change note, splitting planned from done phases.

## Steps

- [ ] Read `ids_in_flight`, `subject_ids`, `resting_reason`, `owed_items` and `badges_payload`.
- [ ] Add the phase attribution as one function used by every caller, the way `ids_in_flight` is one copy.
- [ ] Add the group field to the payload; update the docstring that describes the in-flight rule.

## Notes

- `RESTING_STATES` leaves `planned` out for a feature on purpose. Do not add it there: ADR-0044 is about a phase's status, applied as a separate step.

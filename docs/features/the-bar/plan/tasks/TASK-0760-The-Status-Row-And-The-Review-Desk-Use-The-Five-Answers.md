---
type: "[[task]]"
id: TASK-0760
aliases: ["TASK-0760"]
title: "The status row and the review desk use the five answers: Accept, Change, Reply, Decline and Later"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D1 ('these five') and D3 (keep the status row and the review desk)"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar]]", "[[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked]]"]
related: ["[[REQ-0026-Only-Human-Owned-Transitions]]", "[[FEAT-0060-Transitions-And-Ticks-On-The-Note]]"]
tests: []
---

# The status row and the review desk use the five answers: Accept, Change, Reply, Decline and Later

The status row under a note's header and the review desk still say Approve, Reject, Request changes, Supersede and Cancel. Edwin chose Accept, Change, Reply, Decline and Later for every surface (D1), and kept both surfaces (D3). This task renames their buttons. The statuses they write do not change.

## Definition of Done
- [ ] The status row's buttons read Accept where they read Approve, and Decline where they read Cancel or Supersede. The words change in `note_writes.HUMAN_TRANSITIONS` and nowhere else; a declined requirement is still `cancelled`, and a declined ADR is still `superseded`.
- [ ] `CONFIRM_ACTIONS` follows the rename, so Decline still asks once before it writes.
- [ ] The review desk reads Accept (was "Accept set" and "Approve"), Change (was "Request changes"), Decline (was "Reject" and "Supersede") and Reply (was "Answer"). `DECIDE_LABELS` in `renderer.ts` follows.
- [ ] The overview row for a requirement that waits on Edwin says Accept, not Approve.
- [ ] A Decision record line written after the change uses the new word. Lines already written are left alone.
- [ ] Tests that assert an old word are updated, and `test_the_actuator_row_declares_no_vocabulary` still passes: the verbs live in one module (REQ-0026).

## Steps
- [ ] `rg -n "Approve|Supersede|Request changes|'Reject'|Accept set"` over `src/`, `desktop/src/` and both test folders; list each hit here as a rename or a keep.
- [ ] Rename in `HUMAN_TRANSITIONS` and `CONFIRM_ACTIONS`, then the review desk, then the obligation's verb.
- [ ] Run the Python suite and the desktop suite.

## Files it touches
- `src/project_os_cockpit/note_writes.py`: `HUMAN_TRANSITIONS`, `CONFIRM_ACTIONS`.
- `src/project_os_cockpit/obligations.py`: the requirement obligation's verb, "Approve".
- `desktop/src/renderer/renderer.ts`: the review desk only (the "Accept set" / "Request changes" / "Reject" buttons, the single-note "Request changes" / "Decline" buttons, and `DECIDE_LABELS`). It does not touch the bar's block.
- Tests, only where they assert an old word: `tests/test_human_transitions.py`, `tests/test_decision_phases.py`, `tests/test_delegation.py`, `tests/test_line_route.py`, `tests/test_needs_you_by_phase.py`, `desktop/tests/needs-you-by-phase.test.mjs`, `desktop/tests/home-model.test.mjs`, `desktop/tests/phase-list.test.mjs`.

## Notes
- **Assumption, open to Edwin (FEAT-0172 open question 5).** An issue at triage offers Accept, Defer and Decline. Defer writes `deferred`, which none of the five answers means; Later puts a card away and changes no status. The reading built here keeps Defer as the card's own option beside the five. The other reading turns Defer into Later; it changes what the button does, not only its word.
- Renaming Supersede to Decline on an ADR keeps the status `superseded`. The word on the button and the status written then differ; that is D1's intent ("every surface is renamed"), and the status vocabulary is STATUSES.md's, which this task does not change.

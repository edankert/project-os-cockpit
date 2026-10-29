---
type: "[[task]]"
id: TASK-0760
aliases: ["TASK-0760"]
title: "The status row and the review desk use the five answers: Accept, Change, Reply, Decline and Later"
status: done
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
- [x] The status row's buttons read Accept where they read Approve, and Decline where they read Cancel or Supersede. The words change in `note_writes.HUMAN_TRANSITIONS` and nowhere else; a declined requirement is still `cancelled`, and a declined ADR is still `superseded`.
- [x] `CONFIRM_ACTIONS` follows the rename, so Decline still asks once before it writes.
- [x] The review desk reads Accept (was "Accept set" and "Approve"), Change (was "Request changes"), Decline (was "Reject" and "Supersede") and Reply (was "Answer"). `DECIDE_LABELS` in `renderer.ts` follows.
- [x] The overview row for a requirement that waits on Edwin says Accept, not Approve.
- [x] A Decision record line written after the change uses the new word. Lines already written are left alone.
- [x] Tests that assert an old word are updated, and `test_the_actuator_row_declares_no_vocabulary` still passes: the verbs live in one module (REQ-0026).

## Steps
- [x] `rg -n "Approve|Supersede|Request changes|'Reject'|Accept set"` over `src/`, `desktop/src/` and both test folders; list each hit here as a rename or a keep.
- [x] Rename in `HUMAN_TRANSITIONS` and `CONFIRM_ACTIONS`, then the review desk, then the obligation's verb.
- [x] Run the Python suite and the desktop suite.

## Files it touches
- `src/project_os_cockpit/note_writes.py`: `HUMAN_TRANSITIONS`, `CONFIRM_ACTIONS`.
- `src/project_os_cockpit/obligations.py`: the requirement obligation's verb, "Approve".
- `desktop/src/renderer/renderer.ts`: the review desk only (the "Accept set" / "Request changes" / "Reject" buttons, the single-note "Request changes" / "Decline" buttons, and `DECIDE_LABELS`). It does not touch the bar's block.
- Tests, only where they assert an old word: `tests/test_human_transitions.py`, `tests/test_decision_phases.py`, `tests/test_delegation.py`, `tests/test_line_route.py`, `tests/test_needs_you_by_phase.py`, `desktop/tests/needs-you-by-phase.test.mjs`, `desktop/tests/home-model.test.mjs`, `desktop/tests/phase-list.test.mjs`.

## Notes
- **Assumption, open to Edwin (FEAT-0172 open question 5).** An issue at triage offers Accept, Defer and Decline. Defer writes `deferred`, which none of the five answers means; Later puts a card away and changes no status. The reading built here keeps Defer as the card's own option beside the five. The other reading turns Defer into Later; it changes what the button does, not only its word.
- Renaming Supersede to Decline on an ADR keeps the status `superseded`. The word on the button and the status written then differ; that is D1's intent ("every surface is renamed"), and the status vocabulary is STATUSES.md's, which this task does not change.

## Result

Built 2026-10-29.

- **Status row.** `HUMAN_TRANSITIONS`: a requirement's Approve is now Accept (still writes `approved`); an ADR's and a decision's Supersede is now Decline (still writes `superseded`). The verbs offered anywhere are now Accept, Decline and Defer. `CONFIRM_ACTIONS` is `{"Decline"}`.
- **Overview.** The requirement obligation's verb is Accept, so its row on the left pane and in the line route says Accept.
- **Review desk.** A proposal set: Accept, Change, Decline (were Accept set, Request changes, Reject). A design: Accept, Change, Decline. A proposed ADR, decision or requirement: Accept and Decline (were Accept decision / Supersede and Approve / Cancel). A question: Reply (was Send answer).
- **Kept, deliberately.** The permission prompt still says Approve and Deny (planner's recommendation; Edwin's to confirm). Defer stays an issue's own option at triage, beside the five (this note's assumption). Decision record lines already written keep their old word.
- **Found while renaming: delegation is keyed by verb.** A delegation policy grants `"<verb> <type>"`, so renaming Approve to Accept would have withdrawn a policy line `approve requirement` without a word. No repo under `~/Dev/repos` has a `DELEGATION.md` today, so nothing was lost; `delegation.permits` now reads `approve`, `supersede` and `cancel` as `accept`, `decline` and `decline` on both sides (`RENAMED_VERBS`). `tests/test_delegation.py::test_a_policy_written_with_an_old_verb_still_delegates_the_same_judgment` covers it.
- **Hits listed, per the steps.** Renamed: `note_writes.py` (3), `obligations.py` (1), `renderer.ts` review desk (8 strings). Kept: `renderer.ts`'s permission prompt Approve; `home-model.ts`'s verb order (a table of glyphs, harmless with an unused entry); `test_human_transitions.py`'s negative assertions; `test_decision_reasoning.py`'s Supersede (a record line written in a test, not a served verb).
- **Tests.** `test_human_transitions.py` gains `test_the_status_row_uses_the_five_answers`; eight test files changed their expected word. `test_the_actuator_row_declares_no_vocabulary` passes unchanged.

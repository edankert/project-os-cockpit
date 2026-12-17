---
type: "[[feature]]"
id: FEAT-0175
aliases: ["FEAT-0175"]
title: "A list of checks is walked in the bar one step at a time, with the step highlighted in the test note, writing the same ledger record as the walk page"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 6, rule 3"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "An acceptance check or a short list of checks is walked in the bar one step at a time. The test note above highlights the current step; number keys record pass, partial, fail, blocked or not applicable; every result but a pass asks for one line, and a failure's line becomes an issue at triage. The run writes the same verdict events to the release ledger as the release test page (the page this note first called the walk page; TASK-0773 explains the rename)."
requirements: []
tasks:
  - "[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]"
  - "[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]"
  - "[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]"
  - "[[TASK-0793-The-Reviews-Findings-Are-Fixed]]"
  - "[[TASK-0796-What-The-Second-Review-Noticed-Is-Fixed]]"
  - "[[TASK-0845-The-Steps-A-Person-Runs-Are-Counted-Once-From-Command-And-Hand-Steps]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_response: "All eight findings are fixed in TASK-0793: the bar writes the release test page's `check N:` wording and a test runs the page's own roll-up against it, the step highlighting and the Steps-section search are tested, a step that stops failing is named as no longer applying, the platform comes from the open release, and a missing `rtWorst` is shown as an error."
review_response_date: 2026-10-29
review_round: "2"
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[REQ-0028-Evidence-Names-Its-Witness]]"
  - "[[ADR-0037-A-Verdict-Is-An-Event]]"
  - "[[FEAT-0155-The-Release-Test-Goes-Section-By-Section]]"
---

# A list of checks is walked in the bar

## Goal

Edwin walks an acceptance check from the bar, one step at a time, with the step highlighted in the test note above. A step's result is a value he picks, not a sixth answer (DES-0018, rule 3). The result is written where every other walk writes it.

*(Wording corrected 2026-10-29 after review. This note was written when the page was called the walk page. On 2026-09-27 it became the release test page, and this note now says so. Only the wording changed; the decisions did not.)*

## Scope

- One step per card. The test note's step is highlighted above.
- Number keys pick pass, partial, fail, blocked or not applicable.
- Every result but a pass asks for one line. A failure's line is also drafted as an issue at `triage` linked to the check.
- The last card shows what the run will write before anything is written.
- The run writes verdict events to the release ledger exactly as the release test page does (ADR-0037), naming its witness (REQ-0028). The reason text reads `check N: <line>`, the page's wording, with N the step's number.

Out of scope: retiring the release test page (once the walk page), the acceptance runner or the release test sheet (D7: no view changes for now). The release lifecycle's page.

## Acceptance

- Starting a walk of a test from the bar highlights its first step in the test note above.
- Each number key records that step's result and moves to the next.
- Every result but a pass asks for one line; sending a fail's line creates an issue at `triage` that links the test and the step.
- The last card lists every result and what will be written; nothing is written before Send.
- After Send, the ledger holds the same events the release test page would have written for the same results, with the same words, and Edwin named as the witness.

## Findings

- Marking a check happens in four places today and running a test in three, each writing a different record (DES-0018, round 2's third tab). This feature writes the walk page's record, so the bar does not add a fifth.
- FEAT-0151 built the step-by-step walk and its ledger writes; FEAT-0155 (which superseded it) opens the release test one section at a time.

## Decisions

- The bar calls `note_writes.record_verdict`, the function behind `POST /api/notes/mark-check`, so it cannot write a different event from the release test page. TASK-0773 gives the reasons.
- A check from the bar needs a platform, not an open release. A card with no platform to record on is refused when it is filed.
- Every result but a pass asks for one line, not only a fail, because the ledger refuses a partial, blocked or not-applicable result without a reason. Only a fail becomes an issue.

## Tasks

TASK-0773 to TASK-0775; the order is in `plan/PLAN.md`.

## Verification

Each acceptance line and its proof. The feature stays `doing` until Edwin has walked [[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger|TST-0110]] and the review is done.

- [x] Starting a check from the bar highlights its first step in the test note. *Proof:* `bar-checks.test.mjs`, "the step on screen is highlighted in the note"; seen in a hidden Electron window over a real sidecar.
- [x] Each number key records that step's result and moves to the next. *Proof:* "a pass records the step and moves on" and "every result but a pass asks for one line".
- [x] A fail asks for one line; sending it creates an issue at `triage` that links the test and the step. *Proof:* `test_each_failed_step_becomes_an_issue_at_triage_linking_the_test_and_the_step`.
- [x] The last card lists every result and what will be written; nothing is written before Send. *Proof:* "the last card lists every result and what Send will write" and `test_nothing_is_written_before_send`.
- [x] After Send, the ledger holds the same event the release test page would have written for the same results, with the same words, and Edwin named as the witness. *Proof (after the review, TASK-0793):* "the bar rolls results up exactly as the release test page does for the same results" in `bar-checks.test.mjs` runs the built `rtNoteResults` and `barChecksRollUp` on five result sets and compares them; `test_roll_up_is_pinned_to_the_text_the_release_test_page_writes` pins `roll_up` to literals in the page's `check N:` format; `test_send_writes_the_event_the_mark_check_route_writes_for_the_same_result` sends the same literals through the route and compares the ledger lines (the earlier version built the route's input with `roll_up`, so it compared the bar with itself); `test_who_answered_comes_from_the_secret_not_the_body`. TST-0110 step 7 now compares with what the release test page writes.
- [x] The step highlighting (review finding 3 and 4). *Proof:* "the current step has the current class and a finished step has its result class" and "a step is looked for in the Steps section, not at an earlier mention in Purpose" run the real `noteShown` and `barChecksMark` on a small fake DOM.
- [x] Issues for steps that no longer fail (finding 5). *Proof:* `test_an_issue_filed_for_a_step_that_no_longer_fails_is_named_as_not_applying` and `test_an_answer_with_no_earlier_issue_names_nothing_as_not_applying`. Issues are filed only at Send, never before; the case is a Send that failed part way and is sent again with a changed result.
- [x] The platform and the missing `rtWorst` (findings 6 and 7). *Proof:* "starting a check does not send the checks page filter..." and "a missing rtWorst is an error in the bar, with no Send".

Counts on 2026-10-29, after TASK-0793: `tests/test_card_checks.py` 32 passed; the desktop suite 461 passed (`bar-checks.test.mjs` 23, up from 19). Nine mutations each fail a test: the bar's wording `step`, the page's wording `step`, the current step marked as passed, the result class dropped, the whole-note search, the checks page's platform sent again, the silent `rtWorst` fallback, `roll_up`'s wording, and the stale-issue line removed. The full Python suite was not run in this worktree.

## Review

Two reviewers read commit a3119dc from a clean context on 2026-10-29. The ledger write, the witness name and the issue filing held. Verdict `changes-requested`; all eight findings are answered in TASK-0793.

| # | Claim | Verdict | What was done |
|---|-------|---------|---------------|
| 1 | The ledger's reason says `step N:` where the release test page says `check N:` | Right | The bar and `roll_up` now write `check N:`, the page's wording, because the page's is the existing record. TST-0110 step 6 says so. |
| 2 | The test that proves the ledger matches the page builds its input with `roll_up`, so it compares the bar with itself | Right | A node test runs the page's `rtNoteResults` against `barChecksRollUp`; a Python test pins `roll_up` and the route comparison to literals in the page's format. Each fails when one side changes. TST-0110 step 7 compares with what the page writes. |
| 3 | Nothing tests the step highlighting; two mutations left all tests green | Right | Two node tests run the real marking on a small fake DOM and assert the current step's class and a finished step's result class. Both mutations now fail. |
| 4 | A step's words found earlier in the note (Purpose) highlight the wrong place | Right | The search stays inside the elements after the `Steps` heading; a note with no such heading is searched whole. Tested. |
| 5 | Issues filed for a step that no longer fails stay open after a second Send | Right, narrowly | Issues were already filed only at Send. A Send that failed part way and was sent again with a changed result left them. The card now records them as `issues_stale`, and the answer's text names them as no longer applying. Edwin reads that line in the test note's Decision record, where the answer is written; the session that asked is sent the same text. Tested. |
| 6 | A walk started from a test note sends the checks page filter's platform | Right | The bar sends no platform. The sidecar uses the open release's, then the only ledger's. Tested. |
| 7 | A missing `rtWorst` shows "Some steps have no result yet" | Right | The last card shows an error naming `release-test.js` and offers no Send. Tested. |
| 8 | The note says "walk page" and says only a failure asks for a line | Right | Wording amended with the history kept; this section and the Verification counts added. TST-0110 is not marked: that is Edwin's walk. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All eight findings are fixed. The bar's roll-up is checked against the release test page's own `rtNoteResults`; the Python literals are hand-written; the highlight tests run the real marking. Breaking the Steps-only search, the stale-issue line and the missing-`rtWorst` error each failed a test.

Noticed, not findings: the Review table and TASK-0793 said the bar's last card names stale issues, but the line goes into the answer text and the Decision record; two breaks of the Steps region (no stop at the next heading, no fallback for an empty section) left the tests green. These are fixed in TASK-0796.

## Decision record

> [!note] Accepted at review — 2026-10-29 (user:edwin)
> Answered in the bar, asked by agent:claude: Accept FEAT-0175 at review: A list of checks is walked in the bar one step at a time, with the step highlighted in the test note, writing the same ledger record as the walk page

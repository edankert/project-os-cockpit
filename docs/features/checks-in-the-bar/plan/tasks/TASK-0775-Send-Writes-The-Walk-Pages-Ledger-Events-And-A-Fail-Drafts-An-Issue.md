---
type: "[[task]]"
id: TASK-0775
aliases: ["TASK-0775"]
title: "Send writes the walk page's ledger events, and a failed step drafts an issue at triage"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 6"]
parent: "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]", "[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]"]
blocks: []
related: ["[[ADR-0037-A-Verdict-Is-An-Event]]", "[[REQ-0028-Evidence-Names-Its-Witness]]"]
tests: ["[[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger]]"]
---

# Send writes the walk page's ledger events, and a failed step drafts an issue at triage

When Edwin presses Send on a walk, the bar writes the same verdict events to the release ledger the walk page writes. Each failure's line becomes an issue at triage.

## Definition of Done
- [x] Send writes the same events to the release ledger that the release test page writes for the same results, naming Edwin as the witness (ADR-0037, REQ-0028). A test writes both and compares them. *Evidence:* `test_send_writes_the_event_the_mark_check_route_writes_for_the_same_result`, five result sets, compares the bar's entry with the one `POST /api/notes/mark-check` writes, apart from check and date. Who answered is `ctx.who`: Edwin's name for a signed answer, `agent` for any other, whatever the body claims.
- [x] Each failure's line becomes an issue at `triage` that links the test and the step, with `reported_by` set to who answered (Edwin's name when signed, `agent` otherwise). *Evidence:* `test_each_failed_step_becomes_an_issue_at_triage_linking_the_test_and_the_step`. `create_issue` has no `reported_by` argument, so the bar's handler sets the field after creating the issue; an answer that fails part way and is sent again writes neither the event nor an issue twice.
- [x] A TST note under `docs/tests/acceptance/` walks FEAT-0175's five acceptance lines. *Evidence:* TST-0110.

## Files it touches
- `src/project_os_cockpit/card_checks.py`: the answer handler.
- `src/project_os_cockpit/ledger.py`: called, not changed. If the walk page's writer is not callable as a function, extract it, which also touches `_serve_mark_check` in `server.py`.
- `tests/test_card_checks.py`, `docs/tests/acceptance/TST-####-*.md` (new).

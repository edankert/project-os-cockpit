---
type: "[[task]]"
id: TASK-0773
aliases: ["TASK-0773"]
title: "A test note's steps become a checks card"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 6"]
parent: "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
blocks: ["[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]", "[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]", "[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]"]
related: ["[[ADR-0037-A-Verdict-Is-An-Event]]", "[[REQ-0028-Evidence-Names-Its-Witness]]"]
tests: ["[[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger]]"]
---

# A test note's steps become a checks card

Filing a card of kind `checks` names a TST note. The sidecar reads the note's steps the way the walk page reads them and puts them in the card, so the bar can walk them one at a time.

## Definition of Done
- [x] A `checks` card names a TST note. The sidecar reads its steps and stores them in the card. A note with no steps is refused. *Evidence:* `card_checks._check` reads the steps with `cockpit.manual_test_steps`, the reader behind the Run button on the note, because the old walk page read a separate procedure file and has been the release test page since 2026-09-27. A note that is not an acceptance test, has no steps or has more than 60 is refused. The steps come from the note, never from what the agent sends.
- [x] Which writer the bar calls is decided and written here. *Decision:* the bar calls `note_writes.record_verdict`, the function `POST /api/notes/mark-check` calls for the release test page, and not the route. The route adds only the request's parsing, the platform default and a re-index, so a call from inside the sidecar would be a second hop to the same function. The release test page's roll-up (the most serious of a note's results, each non-pass line joined) is applied in `card_checks.roll_up`, and a test fails if its rank table differs from the page's `RT_RANK`. This answers FEAT-0175 open question 1.
- [x] Whether a check from the bar needs an open release is decided and written here. *Decision:* no release is needed; a platform is. The ledger is per platform and is created on its first write. The platform is the card's own (`platform`, which the window fills from the checks page's picker), else the open release's, else the only ledger's, as `verdict_platform` decides for the release test page. A card with none is refused when it is filed, with a message saying how to name one. This answers FEAT-0175 open question 2.
- [x] `tests/test_card_checks.py` covers filing. *Evidence:* eight tests: steps and platform kept, steps never taken from the agent, no steps, not an acceptance test, no platform (none, one ledger, two ledgers), a platform that cannot be a file name, nothing written before Send, and the kind found by its module name.

## Files it touches
- `src/project_os_cockpit/card_checks.py` (new), registered through TASK-0761's table. It reads with `acceptance.py` and `ledger.py` and changes neither.
- `tests/test_card_checks.py` (new).

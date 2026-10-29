---
type: "[[task]]"
id: TASK-0793
aliases: ["TASK-0793"]
title: "The review's findings are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Two independent reviewers of commit a3119dc, 2026-10-29"]
parent: "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]"]
blocks: []
related: ["[[ADR-0037-A-Verdict-Is-An-Event]]", "[[REQ-0028-Evidence-Names-Its-Witness]]"]
tests: ["[[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger]]"]
---

# The review's findings are fixed

Two reviewers read FEAT-0175 from a clean context. The ledger write, the witness name and the issue filing held. Eight findings did not, and each is a box below.

## Definition of Done
- [x] 1. The bar writes the same reason text as the release test page: `check N: ...`, not `step N: ...`.
- [x] 2. A test compares the bar's roll-up with the page's own `rtNoteResults`, in node, and Python pins `roll_up` to a literal copied from the page. TST-0110 step 7 compares with what the page writes.
- [x] 3. A node test runs the real marking and fails if the current step loses `checks-mark-current` or a finished step loses its result's class.
- [x] 4. A step is highlighted inside the test note's Steps section only, not at an earlier mention in Purpose.
- [x] 5. An issue filed for a step that no longer fails is recorded on the card as `issues_stale` and named as no longer applying in the answer's text. Edwin reads that line in the test note's Decision record; the session that asked is sent the same text.
- [x] 6. A walk started from a test note uses the open release's platform, not the checks page's filter.
- [x] 7. A missing `rtWorst` is an error shown in the bar, not an empty result.
- [x] 8. The note says "release test page" where it said "walk page", says every non-pass result asks for a line, and has a Verification section with the counts.

## Files it touches
- `src/project_os_cockpit/card_checks.py`, `desktop/src/renderer/bar-checks.ts`.
- `tests/test_card_checks.py`, `desktop/tests/bar-checks.test.mjs`.
- The FEAT-0175 note and TST-0110.

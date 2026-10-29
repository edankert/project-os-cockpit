---
type: "[[change]]"
id: CHG-20261029-V-The-Bar-Writes-The-Release-Test-Pages-Words-And-Its-Review-Findings-Are-Fixed
title: "A check walked in the bar now writes the release test page's words to the ledger, and the review's eight findings are fixed"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0793-The-Reviews-Findings-Are-Fixed]]"]
commit: "b178ef8"
pr: ""
impacts: ["src/project_os_cockpit/card_checks.py", "desktop/src/renderer/bar-checks.ts", "desktop/src/renderer/renderer.css", "tests/test_card_checks.py", "desktop/tests/bar-checks.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger]]", "[[ADR-0037-A-Verdict-Is-An-Event]]"]
---

# A check walked in the bar writes the release test page's words to the ledger

## Summary

When Edwin walks a test in the bar and presses Send, the ledger line now reads `check 2: the light is dim`, the same words the release test page writes for the same results. Before, the bar wrote `step 2: ...`, so a line from the bar and a line from the page differed even when the results were identical.

## What changed

- The reason text uses `check N:` in the bar's last card, in what Send writes, and in `roll_up`. N is still the step's number.
- A test now runs the page's own roll-up (`rtNoteResults`) against the bar's on five sets of results. A Python test pins the bar's output to literals in the page's format. The old test built its expected value with the bar's own function, so it could not fail.
- The highlighted step is looked for only after the `Steps` heading of the test note, so a step whose words also appear in Purpose is highlighted in the right place. A note with no `Steps` heading is searched whole.
- A walk started from a test note no longer sends the checks page's platform filter. The sidecar uses the open release's platform, then the only ledger's.
- If `release-test.js` has not loaded, the last card says so and offers no Send. It used to say "Some steps have no result yet".
- If a Send fails part way and is sent again with a changed result, an issue already filed for a step that no longer fails stays open. The card records it as `issues_stale` and the bar's last card says it no longer applies.

## Verification

`tests/test_card_checks.py` 32 passed; the desktop suite 461 passed. Nine mutations each fail a test. TST-0110 step 7 now compares with what the release test page writes, and is still Edwin's walk.

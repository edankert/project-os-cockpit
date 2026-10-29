---
type: "[[change]]"
id: CHG-20261029-L-The-Status-Row-And-Review-Desk-Say-Accept-Change-Reply-And-Decline
title: "The status row and the review desk say Accept, Change, Reply and Decline, the bar's words; the statuses they write are unchanged"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0760-The-Status-Row-And-The-Review-Desk-Use-The-Five-Answers]]"]
commit: "e8c0883"
pr: ""
impacts: ["src/project_os_cockpit/note_writes.py", "src/project_os_cockpit/obligations.py", "src/project_os_cockpit/delegation.py", "desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# The status row and the review desk say Accept, Change, Reply and Decline

**What Edwin sees.** A draft requirement's buttons read Accept and Decline (were Approve and Decline). A proposed ADR's read Accept and Decline (were Accept and Supersede). The review desk's set buttons read Accept, Change and Decline (were Accept set, Request changes and Reject); a single proposed ADR or requirement offers Accept and Decline; a question's button reads Reply. The overview's row for a requirement waiting on him says Accept.

**What does not change.** The status each button writes: an accepted requirement is `approved`, a declined ADR is `superseded`, a declined requirement is `cancelled`. The permission prompt still says Approve and Deny. An issue at triage still offers Defer beside Accept and Decline. Decision record lines already written keep their old words.

**Delegation.** A delegation policy grants a judgment by verb (`approve requirement`). The old verbs are read as the new ones, so a policy written before the rename keeps meaning the same thing. No repo has a policy today.

**Tests.** `test_the_status_row_uses_the_five_answers`, `test_a_policy_written_with_an_old_verb_still_delegates_the_same_judgment`, and eight test files whose expected word changed.

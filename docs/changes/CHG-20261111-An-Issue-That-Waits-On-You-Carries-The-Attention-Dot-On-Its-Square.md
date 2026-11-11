---
type: "[[change]]"
id: CHG-20261111-An-Issue-That-Waits-On-You-Carries-The-Attention-Dot-On-Its-Square
title: "An issue that waits on your check or your decision carries the red attention dot on its square"
status: merged
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source: ["[[TASK-0812-An-Issue-That-Waits-On-You-Carries-The-Attention-Dot-On-Its-Square]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/owner_check.py", "src/project_os_cockpit/cockpit.py", "docs/designs/DES-0004-Attention-In-The-Squares.md"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0004-Attention-In-The-Squares]]", "[[CHG-20261111-Issues-That-Wait-On-Your-Check-Show-On-The-Overview-And-The-Worker-Cards]]"]
---

# An issue that waits on you carries the attention dot on its square

An open issue whose fix waits for Edwin to try it, or whose question waits for his decision, now has the red corner dot on its square. Before, it looked like every other open issue: a hollow square in the issue colour. The dot is the one [[DES-0004-Attention-In-The-Squares|DES-0004]] already uses for "a specific action from you is outstanding", so it appears wherever a square is drawn: the overview's phase strip, the squares on a worker card, and the squares on a context card.

The square's red is the issue type's colour; it never meant a state. Edwin asked about this on 2026-11-11: *"I would like to see the issues indicated in the overview or the worker with a red box to be identified differently if it requires me to verify/validate. (should they not be indicated by a red dot or is this used to indicate a different status?)"* He then agreed to include issues with a question: *"yes addd them to the cockpit change"*.

## What changed

- An issue gets the dot when its status is not terminal and it has a non-empty `check:` (it waits on your check) or a non-empty `question:` (it waits on your decision). An open issue with neither field still gets no dot, as DES-0004 decided in July.
- The rule is `owner_check.waits_on_owner`, beside the check rule the overview's "Waiting on you to verify" list already reads. `PhaseSquares.needs_human` calls it, and every square is drawn from `PhaseSquares`.
- A phase's "N waiting on you" line counts these issues, because it counts the squares with a dot. They do wait on you, so the count is now closer to the truth.

## What did not change

- The badge and the project cards. Both read the obligations, not the dot. So these issues add nothing to the badge, acceptance tests stay off it ([[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests|REQ-0037]]), and a project with only checks or questions still earns no project card.
- `needs_human_for`, the status-only twin a test uses to sweep every status. It cannot see `check:` or `question:`, just as it cannot see `depends:`.

## Files

- `src/project_os_cockpit/owner_check.py`: `issue_question` and `waits_on_owner`.
- `src/project_os_cockpit/cockpit.py`: `PhaseSquares.needs_human` returns True for an issue that waits on you.
- `tests/test_waits_on_you_dot.py`: the rule, the strip, the phase's count, the context and worker squares, and the badge.
- `docs/designs/DES-0004-Attention-In-The-Squares.md`: the dot's members, with a dated line quoting Edwin.
- `docs/reference/cockpit-capability-register.md`: `api.read.nav`, `api.read.note` and `shell.agents.worker-cards`.

---
type: "[[change]]"
id: CHG-20261027-The-Sidecar-Names-The-Worker-That-Comes-Next
title: "The sidecar names the worker that comes next, with what it will do and what it waits for, on /api/cockpit/state"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0706-The-Sidecar-Names-The-Worker-That-Comes-Next]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "aeeb762"
pr: ""
impacts: ["src/project_os_cockpit/next_worker.py", "src/project_os_cockpit/server.py"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-A-Worker-Cards-Third-Line-Shows-The-Tasks-Of-Its-Feature]]"]
---

# The sidecar names the worker that comes next

## Summary

`/api/cockpit/state` now carries `next_worker`: the worker the focus item's lifecycle calls for next, before it has started. It says what that worker will do and what it waits for, in the words a card will show: "Reviews FEAT-0163 once you have run TST-0099". Nothing in the window draws it yet. TASK-0707 gives it a dashed card under the worker cards.

## The rule

There is one rule for now (FEAT-0167, decision 4):

- **When:** the focus item is a feature, and it is at `review`, or every one of its tasks is finished and it has no review verdict. A cancelled task counts as finished. A feature with no tasks does not qualify, and nor does a cancelled or superseded feature.
- **Who:** the independent reviewer, which will review that feature.
- **What it waits for:** each manual test covering the feature that is not `passing`. A manual test is one with no `command:`, and it covers the feature through `covers:`. A retired test is not waited for. *(Corrected 2026-10-27 by [[TASK-0707]], [[CHG-20261027-A-Finished-Agent-Stays-Until-The-Next-Prompt-And-The-Next-Worker-Has-A-Dashed-Card]]: an acceptance test never reaches `passing`, because it rests at `active` and its verdict is in the release ledger. It now counts as run when no platform's ledger still owes it, by `ledger.owed`. Any other manual test still counts as run when it is `passing`.)*
- **Not while one runs:** if an independent reviewer is already running in the session, it has its own card, so no next worker is named.

Any other focus item, a task among them, names no next worker. FEAT-0167 open question 1 asks Edwin whether to add rules, such as the planner for a feature with no tasks.

## What the sidecar serves

`next_worker` is `null`, or an object with:

- `type`: `independent-reviewer`;
- `colour`: `reviewer`, the colour slot the worker cards use for it (teal);
- `on`: the feature, as `{id, type, title, rel}`;
- `does`: `Reviews FEAT-0167`;
- `waits_for`: `you have run TST-0103`, or `null`; two tests read `TST-0101 and TST-0103`, three `TST-0101, TST-0102 and TST-0103`;
- `waits_on`: the IDs of those tests;
- `text`: the line a card shows, `Reviews FEAT-0167 once you have run TST-0103`.

It is served whether or not a session is live. A failure is logged and serves `null`.

## Who notices

- **Edwin**, not yet. The dashed card comes with TASK-0707.
- **Deck** tracks this through the capability register's new `api.read.next-worker` row. The words come from the sidecar, so both applications say the same thing.

## Verification

- `tests/test_next_worker.py`, 11 tests: a feature at `review`; a feature with every task finished and no verdict; the tests it waits for, and the automated, passing and retired ones it does not; the wording for one, two and three tests; a feature with a verdict, with work left, with no tasks, and cancelled; a task in focus, even at `review`; no focus; a reviewer already running, and one that has finished; and `/api/cockpit/state` serving it and `null`. pytest: 2377 passed, 16 skipped.
- Mutation check: 14 mutations each failed a test. Among them: any focus type allowed, the verdict ignored, `review` ignored, a feature with no tasks counted as finished, only `done` counted as finished, a running reviewer ignored, automated or passing tests waited for, and the route not serving it.
- On this repo's notes, FEAT-0167 is in focus with tasks left, so `next_worker` is `null`. It takes 1 ms.

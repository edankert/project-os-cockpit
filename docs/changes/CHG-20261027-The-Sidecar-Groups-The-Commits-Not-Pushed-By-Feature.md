---
type: "[[change]]"
id: CHG-20261027-The-Sidecar-Groups-The-Commits-Not-Pushed-By-Feature
title: "The sidecar serves the commits not pushed grouped by feature, on a new route, with the total unknown when there is no upstream"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0712-The-Sidecar-Groups-The-Commits-Since-The-Last-Push-By-Feature]]", "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
commit: "7df4b42"
pr: ""
impacts: ["src/project_os_cockpit/unpushed.py", "src/project_os_cockpit/server.py"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overview-Shows-Where-The-Workers-Are]]"]
---

# The sidecar groups the commits not pushed by feature

## Summary

The sidecar has a new route, `/api/cockpit/unpushed`. It lists the commits not pushed, grouped by the feature each one is for. Nothing draws it yet: the overview's Since the last push section ([[TASK-0713]]) will.

On this repo today it answers 63 commits in 11 groups:

| feature | commits | latest subject, shortened |
| --- | --- | --- |
| FEAT-0168 | 3 | The overview shows where the workers are |
| FEAT-0165 | 5 | FEAT-0165 is built and proved |
| FEAT-0167 | 9 | A finished agent's card… |
| … seven more features | 22 | |
| no feature | 24 | Records the commit in the change note. |

## Which feature a commit is for

FEAT-0168's decision 3 sets the rule:

1. A commit goes to the first feature its subject names.
2. When it names no feature, it goes to the parent feature of the first task it names.
3. Anything else is "no feature": a commit that names only an issue, a change note, or nothing.

Only an ID that resolves to a note counts. A subject naming `FEAT-9999`, which no note carries, is read as naming nothing. An issue with a parent feature is still no feature, as the decision says.

**Two things Edwin may want to change.**

- **Nearly a third of the commits are no feature.** On this repo 24 of 63 are, and almost all of them are the "Records the commit in the change note." commits that every close-out makes. Each names only its change note. Sending a change note's commit to the change note's own `features:` would fold them into their feature. That departs from decision 3, so it is not done.
- **"The first feature named" is the lowest-numbered one.** `close-out-commit.sh` writes a subject's IDs in sorted order, so a commit for FEAT-0168 that also names FEAT-0165 counts under FEAT-0165.

## Why a new route

`/api/cockpit/commits` serves the latest N commits, pushed or not, and caches on HEAD. A push moves the upstream and leaves HEAD where it was, so a grouping cached there would outlive the push it describes. The new route keeps no cache of its own. `fresh=1` declines git_state's ten-second reading after a push, as `/api/cockpit/history` does. The existing route and its callers are unchanged.

## The payload

- `total`: the number of commits not pushed. It is None, not zero, when the branch has no upstream, because "nothing to push" and "cannot tell" are different facts.
- `kind`: the remote's kind, `backup`, `deploy` or `none`, so the Push button can refuse a deploy remote without another request.
- `groups`: newest first, no feature last. Each has the feature's `id`, `title` and `rel` (empty for no feature), its `count`, and the latest commit's `subject`, `sha` and `when`.

The capability register gains an `api.read.unpushed` row and a log line.

## Verification

- **Tests:** pytest 2399 passed, 17 skipped. `tests/test_unpushed_by_feature.py`, 7 tests, builds a repository with an upstream, four notes and commits not pushed. It covers a feature named directly, a task sent to its parent, two features counting under the first, a feature winning over a task, an issue, a change note, an unknown ID and nothing as no feature, the order of the groups, nothing to push, no upstream, and the route's lack of a cache.
- **Mutations:** 10 mutations each failed a test. Three more changed nothing the payload can show, and are recorded as equivalent rather than counted:
  - matching `ISS-*` IDs without acting on them;
  - counting the commit list instead of `ahead`, which always agree;
  - sending an issue to its parent feature, which `now_trail` cannot resolve, because it maps only tasks, requirements and tests to a parent.

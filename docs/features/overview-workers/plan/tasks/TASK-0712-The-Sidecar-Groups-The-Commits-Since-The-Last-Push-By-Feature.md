---
type: "[[task]]"
id: TASK-0712
aliases: ["TASK-0712"]
title: "The sidecar serves the commits not pushed grouped by feature: for each feature its commit count and latest subject, and a no-feature group"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature]]"]
related: []
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# The sidecar serves the commits not pushed grouped by feature: for each feature its commit count and latest subject, and a no-feature group

New data: the commits since the upstream, grouped by the feature each message names. Python only; needs no answer from Edwin.

## Definition of Done

- [x] The commits between the upstream and HEAD are read through `git_state.py`'s helpers. *Evidence:* `unpushed_payload` in the new `src/project_os_cockpit/unpushed.py` reads `git_state.read` (or `read_fresh` with `fresh=1`): the `@{u}..HEAD` range, newest first, uncapped.
- [x] Each commit goes to the first feature its message names, or to the parent feature of the first task it names; otherwise to "no feature" (FEAT-0168, decision 3). *Evidence:* `feature_of_subject`. It reads the commit's subject, which is what `git_state` keeps. Only an ID that resolves to a note of the right type counts, so a subject naming `FEAT-9999` is read as naming nothing. A task reaches its feature through `now_trail`'s `_feature_of`, the same step the worker cards use. An issue with a parent feature stays no feature, as decision 3 says. **Note:** `close-out-commit.sh` writes a subject's IDs in sorted order, so "the first feature named" is the lowest-numbered one. On this repo, 24 of the 63 commits not pushed are no feature, nearly all "Records the commit in the change note." `tests/test_unpushed_by_feature.py`, five grouping tests.
- [x] Each group carries the feature ID, its title, the number of commits and the latest commit's subject; the payload also carries the total. *Evidence:* each group has `id`, `title`, `rel`, `count`, and the latest commit's `subject`, `sha` and `when`. The groups run newest first, with no feature last. The payload carries `total` and `kind` (the remote's kind, so the renderer can refuse a deploy remote). `tests/test_unpushed_by_feature.py`.
- [x] A repository with no upstream answers with the total unknown, not zero. *Evidence:* `total` is `GitState.ahead`, which is None when `rev-list @{u}..HEAD` cannot run. `tests/test_unpushed_by_feature.py`, "no upstream is an unknown total, not zero".
- [x] Served on `/api/cockpit/commits` with a parameter, or a new route if the existing one cannot carry it without changing its callers; the task says which and why. *Evidence:* **a new route, `/api/cockpit/unpushed[?fresh=1]`.** `/api/cockpit/commits` serves the latest N commits whether pushed or not, and caches on HEAD. A push moves the upstream and leaves HEAD where it was, so a grouping cached there would outlive the push it describes. The new route keeps no cache of its own; `fresh=1` declines git_state's ten-second reading after a push, as `/api/cockpit/history` does. `tests/test_unpushed_by_feature.py`, "the route serves it without a cache of its own".
- [x] Tests: a feature named directly; a task mapped to its parent; two features naming the first; an issue only as no feature; no upstream. *Evidence:* `tests/test_unpushed_by_feature.py`, 7 tests. pytest 2399 passed, 17 skipped. 10 mutations each failed a test. Three more changed nothing the payload can show and are recorded as equivalent: matching `ISS-*` IDs without acting on them; counting the commit list instead of `ahead`, which always agree; and sending an issue to its parent feature, which `now_trail` cannot resolve because it maps only tasks, requirements and tests to a parent.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for commits grouped by feature, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* a new `api.read.unpushed` row and a log line; [[CHG-20261027-The-Sidecar-Groups-The-Commits-Not-Pushed-By-Feature]].

## Steps

- [x] Read `_serve_cockpit_commits` and `git_state.read`.

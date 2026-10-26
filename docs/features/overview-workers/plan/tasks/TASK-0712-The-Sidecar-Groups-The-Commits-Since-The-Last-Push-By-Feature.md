---
type: "[[task]]"
id: TASK-0712
aliases: ["TASK-0712"]
title: "The sidecar serves the commits not pushed grouped by feature: for each feature its commit count and latest subject, and a no-feature group"
status: backlog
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

- [ ] The commits between the upstream and HEAD are read through `git_state.py`'s helpers.
- [ ] Each commit goes to the first feature its message names, or to the parent feature of the first task it names; otherwise to "no feature" (FEAT-0168, decision 3).
- [ ] Each group carries the feature ID, its title, the number of commits and the latest commit's subject; the payload also carries the total.
- [ ] A repository with no upstream answers with the total unknown, not zero.
- [ ] Served on `/api/cockpit/commits` with a parameter, or a new route if the existing one cannot carry it without changing its callers; the task says which and why.
- [ ] Tests: a feature named directly; a task mapped to its parent; two features naming the first; an issue only as no feature; no upstream.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for commits grouped by feature, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read `_serve_cockpit_commits` and `git_state.read`.

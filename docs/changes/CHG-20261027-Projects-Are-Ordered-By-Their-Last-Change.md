---
type: "[[change]]"
id: CHG-20261027-Projects-Are-Ordered-By-Their-Last-Change
title: "The Projects panel orders projects by when something last changed in them, not by when they were opened, so selecting one does not move it"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0735-Projects-Are-Ordered-By-Their-Last-Change-Not-By-Being-Opened]]"]
commit: "4acaba0"
pr: ""
impacts: ["desktop/src/renderer/project-health.ts", "desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]]", "[[CHG-20261027-Opening-A-Project-Redraws-The-Projects-Panel-At-Once]]"]
---

# Projects are ordered by their last change

## Summary

Selecting a project no longer moves it in the Projects panel. Projects now move only when something changes in the project itself, and the one that changed last is at the top. Edwin did not like projects jumping when he selected them.

These count as a change:

- the session's state: working, waiting for you, needs you, or idle;
- git: the number of record files not committed, or of commits not pushed;
- CI: a new run, or a run's result;
- the latest test run's result.

A session sends several hook events a second while it works, so only a change of state counts, not each event. Otherwise two busy projects would keep swapping places. A fact arriving for the first time is not a change, nor is text that moves by itself, such as a CI run's age.

Selecting a project does not count. Neither does "since you looked", which resets when you look, nor the card's workers, which switch to the open project's own reading when it is opened.

When the cockpit first sees a project, it places it by when its session last did something. The times of the last changes are kept in the window's local storage, so the order survives a restart. The selected project still gets its blue outline at once.

## Risk scan

None applies: no dependency, file, variable or contract. One small entry in the window's local storage, a convenience whose loss only resets the order.

## Verification

- `desktop/tests/project-health.test.mjs`: each change moves a project; a fact arriving, a CI run's age, a test run's count text and a fact going unknown do not; a fact coming back different does.
- `desktop/tests/project-cards.test.mjs`: the order, with opening a project leaving it in place and a busy session's further events changing nothing; storage that fails or holds damaged entries.
- 14 mutations each fail a test. Desktop 344 passed.

---
type: "[[task]]"
id: TASK-0735
aliases: ["TASK-0735"]
title: "The Projects panel orders projects by when something last changed in them, not by when they were opened, so selecting one does not move it"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'I don't like the way the projects move when selected, maybe we can do this differently, can we have them only change order when actually something changes in the project themselves, i.e. have the last changed project at the top?'"
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0724-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]]", "[[TASK-0730-Opening-A-Project-Redraws-The-Projects-Panel-At-Once]]"]
tests: []
---

# Projects are ordered by their last change, not by being opened

TASK-0724 put the last active project first, counting an opening as activity, and TASK-0730 made the card move the moment it is opened. Edwin, seeing it: he does not like projects moving when selected. A project should move only when something changes in the project itself, with the last changed project at the top.

## What counts as a change

Only things that selecting a project cannot cause:

- **The session's state:** working, waiting for you, needs you, idle. A change of state, not each hook event: a busy session sends several events a second, and two busy projects would keep swapping places.
- **Git:** the number of record files not committed, and the number of commits not pushed.
- **CI:** a new run (its link), or a run's result.
- **The latest test run's result.**

Not counted: being opened; "since you looked", which resets when you look; the workers on the card, which switch to the open project's own reading when it is opened; texts that move on their own, such as a CI run's age.

A fact not known yet (no git reading, no CI file) is not a change when it arrives. When the cockpit first sees a project, its time is when its session last did something. The last change times are kept in the window's local storage, so the order survives a restart.

## Definition of Done

- [x] Opening a project does not move it; its card still gets the blue outline at once (TASK-0730). *Evidence:* `openWorkspace` no longer sets `lastOpened`, and the order no longer reads it; the redraw on opening stays, for the outline. Test: opening ws1 leaves the order as it was.
- [x] A project moves to the top when one of the changes above happens in it. *Evidence:* `projectChangeKey` and `stampProjectChange` in `project-health.ts`; `noteProjectChanges` stamps each project before the sort. Tests: a commit, an edit, a new CI run, a CI result, a test result and a state change each move a project.
- [x] A fact arriving for the first time is not a change; a session event that does not change the state is not a change. *Evidence:* a fact is a change only when known before and now; a hook event in the same state changes nothing, and a CI run's age or a test run's count text are not read.
- [x] The order survives a restart; storage that cannot be read or written leaves the order working for the session. *Evidence:* the stamps are saved in local storage (`cockpit.projectChanges`) on each change and loaded at start; storage that throws or holds damaged entries is ignored. Test with a failing and a damaged store.
- [x] Tests: the change rule, the order, opening not moving a project; mutations fail them. *Evidence:* `project-health.test.mjs` (the change rule), `project-cards.test.mjs` (the order, opening not moving a project, the storage); `attention-mixed-session.test.mjs` given the new stamps. 14 mutations each fail a test. Desktop 344 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261027-Projects-Are-Ordered-By-Their-Last-Change]].

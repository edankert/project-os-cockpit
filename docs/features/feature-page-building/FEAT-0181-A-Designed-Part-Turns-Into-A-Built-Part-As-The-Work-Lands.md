---
type: "[[feature]]"
id: FEAT-0181
aliases: ["FEAT-0181"]
title: "A designed part turns into a built part as the work lands — the feature's page counts parts built and checks proven, and nothing on it waits on you"
status: backlog
phase: "[[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]"
owner: user:edwin
created: 2026-11-14
updated: 2026-11-14
source:
  - "Edwin 2026-11-14: 'also then showing the features progress as it is implemented'"
  - "Mock-up, boards 2 and 5: https://claude.ai/artifact/ND7X9FmvidGyjbgk985NuD (private to Edwin; invented example)"
goal: "While a feature is being built, its page shows the same drawing as at design time, with each built part drawn as real and each proven check filled in, so Edwin sees how far it is without reading a task list."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
related:
  - "[[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]]"
  - "[[FEAT-0179-A-Finished-Feature-Opens-On-Its-Parts-And-Their-Checks]]"
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
  - "[[FEAT-0066-Visual-Evidence]]"
---

# A designed part turns into a built part as the work lands

**Not started and not accepted.** This is the Building stage of [[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]. It needs the list of parts that [[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]] adds.

## Goal

The page keeps the drawing Edwin accepted. A screen that has been built shows its real picture in place of the wireframe. A step that has been built is drawn solid in place of dashed. The checks under a built part fill in as they pass. Two counts sit at the top, each naming what it counts: "2 of 3 screens built" and "5 of 9 checks proven". The page says that nothing waits on him.

## Findings

- **Progress is shown today as tasks.** [[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]] draws the tasks of a worker's feature as squares. A task is the agent's unit of work. This feature shows the same progress in the unit Edwin accepted, which is the part.
- **"Built" must not be the agent's claim.** PHASE-048 decision D7 recommends deriving it: a screen is built when a picture newer than its wireframe exists, and a step is built when every check under it has a result. That makes the count a roll-up the cockpit computes and never types, which is the rule in [[DES-0016-Levels-Of-Abstraction]].
- **A real picture needs someone to take it.** [[FEAT-0066-Visual-Evidence]] attaches a picture to a result. No rule says an agent takes a screenshot when it finishes a screen. Without one, a built screen keeps its wireframe and the count stays at zero.
- **The stage is derived.** Designed is a feature with an accepted drawing and no built part. Building is at least one built part. Complete is every part built. No new status is needed.
- **No number on the page is a time.** [[FEAT-0155]] removed time estimates of every kind from the release test, and the same holds here.

## Open questions

1. Does an agent owe a screenshot when it finishes a screen, and what enforces it? A hook at task close-out is the place the cockpit already checks things.
2. Is a step with no check under it ever "built"? Recommended: it shows as built with the words "no check", so the gap is named.
3. Does the page update while Edwin watches, or when he opens it? [[FEAT-0161]] already streams a live test run.
4. Does this replace the task squares on the worker card, or sit beside them?

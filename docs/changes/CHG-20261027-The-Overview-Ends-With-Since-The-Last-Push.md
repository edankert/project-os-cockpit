---
type: "[[change]]"
id: CHG-20261027-The-Overview-Ends-With-Since-The-Last-Push
title: "The overview ends with Since the last push: the count, the Push button that refuses a deploy remote, and one row per feature; FEAT-0168 is built and its ten criteria proved"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature]]", "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "7813f31"
pr: ""
impacts: ["desktop/src/renderer/since-push.ts", "desktop/src/renderer/where-workers.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Sidecar-Groups-The-Commits-Not-Pushed-By-Feature]]", "[[CHG-20261027-The-Overview-Shows-Where-The-Workers-Are]]", "[[CHG-20261027-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[CHG-20261027-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"]
---

# The overview ends with Since the last push

## Summary

The overview's centre now ends with **Since the last push**, the third of DES-0017 plate 1's sections. With it, FEAT-0168 is built.

- **The heading line** says how many commits are not pushed, "65 commits not pushed", and holds the Push button, "Push 65".
- **One row per feature** follows: the feature's ID in the feature colour, which opens the feature, then "4 commits", then the latest commit's subject. "no feature" comes last, in grey.
- **Nothing is drawn when nothing is unpushed.** A count that cannot be taken is said in words, "No upstream set, so nothing can say what is not pushed" or "No remote, so nothing here is backed up", with no button.

The rows come from `/api/cockpit/unpushed` ([[TASK-0712]]).

## The Push button

The button is the one the History page and the fleet already use, so the rule that stops a click from publishing a live website is still in one place.

- **A deploy remote is never offered.** Its button reads "deploy remote" and cannot be clicked, and the section shows the button's own explanation: the remote is a deployment target, not a backup. That sentence is still written once, in `buildPushControl`; `test_the_push_has_exactly_one_implementation` now counts three surfaces and checks the section writes no sentence of its own. `ipc/git.ts` checks again and refuses, as before.
- **Only the click pushes.** Drawing the section pushes nothing.
- **A refused or failed push says so on the section**, "Not pushed: …", as well as in the status bar. For this, `buildPushControl` gained an optional `onResult` and `runPush` returns its result. Its other callers are unchanged.

After a push, the overview repaints itself as it already did after a push from History, and the section reads the fresh count.

## Where the workers are, without phases

Looking at a repository with no phase notes found two wrong texts in Where the workers are. It said "No worker is on a phase", and its heading told the reader to click a phase on the left. A project without phases now reads "No worker is on a note" and "the workers' notes · this project has no phases".

## FEAT-0168

FEAT-0168's Verification names a test for each of its ten criteria. The overview was looked at on this repository, your-sudoku and obsidian-supernote-sync, which has no phase notes. Each ran in the live harness against its own sidecar, in a separate Electron instance:

| repository | commits not pushed | groups |
| --- | --- | --- |
| project-os-cockpit | 65 | 10 features and no feature |
| your-sudoku | 68 | 11 features and no feature |
| obsidian-supernote-sync | 38 | no feature only |

The harness runs no Claude session, so Now, in detail and Where the workers are showed their empty text there. Their drawn state is covered by their tests and by a mock against the built stylesheet.

[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|TST-0104]] is matched to what was built and is `active`. FEAT-0168 stays `doing` until Edwin walks it and the independent review is done.

The Since you looked digest still sits above the three sections. Its Caught up button is the only control that moves the "since you looked" mark, and FEAT-0168 open question 1 asks Edwin where it should go.

## Impact

- **Renderer**: the new `since-push.ts` decides what the section says, and `fillSinceLastPush` in `renderer.ts` draws it. `whereTexts` in `where-workers.ts` words Where the workers are for a project without phases.
- **Capability register**: the `shell.pages.overview` row is completed, with a log line.

## Verification

- **Tests:** desktop 303 passed; pytest 2399 passed, 17 skipped.
  - `desktop/tests/since-push.test.mjs`, 5 tests, runs the built `since-push.js` and the built `fillSinceLastPush`, `buildSinceLastPushRow`, `buildPushControl` and `runPush`, with the sidecar and the push stubbed. It covers the heading, the rows and no feature, the deploy refusal, the click as the only push, a failed push said on the section, nothing drawn for zero or an unreachable sidecar, and the unknown count in words.
  - `desktop/tests/where-workers.test.mjs` adds the phase-less wording.
- **Mutations:** 25 mutations each failed a test. Among them: drawing zero, an unknown count as zero, a deploy remote offered as a backup, a push on draw, a silent failure, the result not passed back, the section shown on a sidecar error, an untyped ID, a typed no-feature row, and the wrong route.

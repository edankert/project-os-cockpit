---
type: "[[change]]"
id: CHG-20261027-A-Click-On-A-Worker-Card-Is-Not-Lost-To-A-Redraw
title: "A click on a worker card or a project card is no longer lost when the cards are redrawn between the mouse press and the release"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0733-A-Click-On-A-Worker-Card-Is-Not-Lost-To-A-Redraw]]"]
commit: "7d9c329"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-A-Selected-Card-Shows-It-Is-Selected-While-Its-Prompt-Is-Held]]"]
---

# A click on a worker card is not lost to a redraw

## Summary

Clicking a worker card now always selects it, even while its session is busy. Edwin could select the independent reviewer's card, but then clicking main's often did nothing.

The selection code was right. The click itself was lost. The worker cards are rebuilt on every state event from the session, which can be several a second while a worker is busy. A click is a mouse press and a release on the same element. When the card under the pointer was replaced between the two, the browser delivered no click. This was measured in the live harness with real mouse input: with no redraw, every click selected its card; with one redraw between press and release, none did.

Now, while the mouse button is down over the worker cards, a redraw waits. It runs once, just after the release, so the click lands on the card that was pressed. The Projects panel gets the same hold, because a busy session redraws its project's card whenever the card's summary line changes. The squares and note links inside the cards benefit too.

TASK-0723 this morning blamed a hidden selection ring for the same report. That fix stands, but it was not the main cause.

## Risk scan

None applies: no dependency, file, variable, contract or runtime change. A redraw is delayed only while a mouse button is held over the cards.

## Verification

- `desktop/tests/project-cards.test.mjs`: a redraw during a press is held, only the last one runs, and it runs once, after the release; a cancelled press lets go too; both surfaces ask before drawing. 6 mutations each fail it.
- Live harness, real mouse input: the reviewer and then main are selected with a redraw between press and release.
- Desktop 340 passed.

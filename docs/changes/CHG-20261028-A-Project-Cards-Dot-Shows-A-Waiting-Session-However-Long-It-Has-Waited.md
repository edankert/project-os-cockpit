---
type: "[[change]]"
id: CHG-20261028-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited
title: "A project card's dot shows a waiting session however long it has waited, and the open ring goes"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0743-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited]]"]
commit: "5e8a0a8"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-An-Old-Reading-Is-An-Open-Grey-Dot-And-One-Missed-Read-Changes-Nothing]]", "[[CHG-20261028-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot]]"]
---

# A project card's dot shows a waiting session however long it has waited

## Summary

The dot before a project's name in the Projects panel now follows its session's state however long the session has waited. A session that is working, waiting for you or needs you is blue, amber or red at any age. Amber and red pulse only in the first hour, as before. A finished turn or an error is coloured only in the first hour, as before. Otherwise the dot is filled grey, meaning no session is at work.

Before this, a session that had waited more than about an hour was drawn grey, the same as a project with no session at all. Edwin's Your Sudoku, waiting since the night before, had the same dot as your-applications.com, which had nothing running.

The open grey ring from earlier today is gone. It said "this is an old reading", but the cockpit reads each project's session state from the project folder with or without a sidecar, so the dot's state is current.

A state file can still say "waiting" after its Claude process was killed. When the project's sidecar is running and says no session is live, an old state is not believed and the dot is grey. A recent state is believed over the sidecar, because it is newer than the sidecar's last reading. The rail keeps its own rule (ISS-0105).

## Risk scan

None applies. One known gap: for a project with no sidecar, a killed session's "waiting" stays amber until the project is opened.

## Verification

- `desktop/tests/project-cards.test.mjs`, "the dot follows the session however long it has waited": each state while warm and while cold, a decayed busy, the sidecar's word over an old state and not over a warm one, and no seen line or ring.
- 7 mutations: 6 fail a test. The seventh gives a decayed busy the `agent-idle` class, which has no colour, so it draws the same grey.
- Live harness at the panel's real width: a session waiting 10 h is amber, a project with no session filled grey, and no ring.
- Desktop 357 passed.

---
type: "[[change]]"
id: CHG-20261028-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot
title: "A project card with no active session has a grey dot, as its rail icon does"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0740-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot]]"]
commit: "212f76a"
pr: ""
impacts: ["desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-A-Permission-Prompt-Sits-In-Its-Project-Card]]"]
---

# A project card with no active session has a grey dot

## Summary

Every card in the Projects panel now has a dot before the project's name. A project with no active session used to have an empty space there, so its name had nothing beside it. Edwin found those cards looked unanchored next to the ones with a coloured dot.

The dot is grey when no session is active, the same grey as the dot on the project's icon in the rail. A live session keeps its colour: blue while it works, amber while it waits, red when it needs you, green when it has finished.

## Risk scan

None applies.

## Verification

- `desktop/tests/project-cards.test.mjs`, "a card with no active session has the rail icon's grey dot": the card's dot has the rail dot's grey, and each live state keeps its colour; 3 mutations each fail it.
- Live harness at the panel's real width: two quiet projects with grey dots, one working (blue), one waiting (amber).
- Desktop 354 passed.

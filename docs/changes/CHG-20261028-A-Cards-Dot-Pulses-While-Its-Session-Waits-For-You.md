---
type: "[[change]]"
id: CHG-20261028-A-Cards-Dot-Pulses-While-Its-Session-Waits-For-You
title: "A card's dot pulses while its session waits for you"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0745-A-Cards-Dot-Pulses-While-Its-Session-Waits-For-You]]"]
commit: "8a102c2"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited]]"]
---

# A card's dot pulses while its session waits for you

## Summary

On a project card, a red dot (a session that needs you, such as for a permission) now pulses however long it has waited. An amber dot (a session waiting for your next prompt) pulses for the first hour and is then steady. A blue dot (working) is steady. Looking at the project's terminal no longer stops a card's pulse.

Before, both pulses came from the card's "waiting" or "needs you" kind, which a card has only in the session's first hour. So red stopped pulsing after an hour, a card minted for another reason never pulsed, and two seconds in the project's terminal stopped either. Edwin saw his waiting sessions steady and read it as the pulse not working.

The rail icons keep their own rules. Reduce motion still stops every pulse.

## Risk scan

None applies: a CSS and class change in the shell's own panel.

## Verification

- `desktop/tests/project-cards.test.mjs`, "amber pulses in the first hour of waiting, red at any age…": the pulse rules, no pulse on blue, no seen rule on cards, reduce motion. "the dot follows the session however long it has waited…" now also checks that a card is marked warm exactly while its session is, and not for a decayed state.
- 9 mutations each fail a test.
- Desktop 360 passed.

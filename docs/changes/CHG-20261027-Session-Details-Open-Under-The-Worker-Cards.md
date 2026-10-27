---
type: "[[change]]"
id: CHG-20261027-Session-Details-Open-Under-The-Worker-Cards
title: "Session details open in the right pane, under the worker cards, instead of above the terminal"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0731-Session-Details-Open-Under-The-Worker-Cards]]"]
commit: "0550238"
pr: ""
impacts: ["desktop/src/renderer/index.html", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-Each-Worker-Has-A-Card-In-The-Right-Pane-And-The-Band-Above-The-Terminal-Is-Gone]]"]
---

# Session details open under the worker cards

## Summary

Clicking "Session details ▾" under the worker cards now opens the panel right there, at the bottom of the workers section in the right pane. It used to open above the terminal, in the centre column, away from the button. Edwin pointed it out.

TASK-0703 moved the button under the cards when it removed the band above the terminal, but left the panel where the band had been. The panel shows the same things as before: the session's validator errors, the notes it worked on and the files it touched.

The panel now takes the right pane's width and has no short scrolling box of its own, because the right pane scrolls.

## Risk scan

None applies: no dependency, file, variable, contract or runtime change. Only where one element sits on the page.

## Verification

- `desktop/tests/worker-cards.test.mjs` pins the panel inside the workers section, after its button, and nowhere above the terminal. It fails against the previous page.
- Seen in the live harness: opened, the panel sits under "Session details" at the bottom of the workers section.
- Desktop 340 passed.

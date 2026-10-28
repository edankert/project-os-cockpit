---
type: "[[change]]"
id: CHG-20261028-A-Permission-Prompt-Sits-In-Its-Project-Card
title: "A permission prompt sits in its project's card, under the worker that asks"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0739-A-Permission-Prompt-Sits-In-Its-Project-Card-Under-Its-Worker]]"]
commit: "526657c"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-Each-Project-Card-Has-A-Line-Around-It]]"]
---

# A permission prompt sits in its project's card

## Summary

A permission prompt now appears inside its project's card in the Projects panel, where the line of the worker that asks used to be. "main waiting for your permission" becomes main's prompt itself: a red dot, "main wants to run · 3 min", the command in full, and Approve · Deny. Edwin chose this from five layouts drawn with the same four prompts.

The prompt is a box with a red tint and rounded corners but no line, so it reads as part of the card and not as a second card. A prompt handed to the terminal is grey and says to answer there.

The prompt no longer shows the session and subagent IDs (Edwin: "they have no meaning to me"). Inside a card it does not repeat the project's name.

A prompt that matches no worker on the card goes under the workers. Examples are a prompt from another session in the same project, or one from an agent the card has not listed yet. A prompt whose project has no card keeps a row of its own at the top, with the project's name, boxed the same way. That box reverses TASK-0670's plain row, at Edwin's choice.

The card's main area is no longer a button, because Approve and Deny now sit inside it and a browser takes a button out of a button. It can still be focused, and Enter or Space opens it. A click inside a prompt no longer also opens the card's page.

## Risk scan

None applies.

## Verification

- `desktop/tests/project-cards.test.mjs`: a prompt takes its worker's line, an unmatched one goes under the workers, a card with no workers still carries its prompt, a prompt with no card gets its own row first with the project's name, no IDs or project name in a card, and a click in a prompt stops there; the card's main area is a focusable element with the button role, and Enter and Space open it.
- `desktop/tests/approval-card.test.mjs`: the card text has no session field and no ID; the prompt's box is tinted with no line, grey once handed to the terminal, and has its own red dot.
- 18 mutations each fail a test.
- Live harness at the panel's real width, with five prompts across three projects.
- Desktop 353 passed.

---
type: "[[change]]"
id: CHG-20261027-Opening-A-Project-Redraws-The-Projects-Panel-At-Once
title: "Opening a project redraws the Projects panel at once: its card gets the blue outline and moves to the top straight away"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0730-Opening-A-Project-Redraws-The-Projects-Panel-At-Once]]"]
commit: "1603b79"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0724-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]]"]
---

# Opening a project redraws the Projects panel at once

## Summary

When you open a project, its card in the Projects panel now gets the blue outline and moves to the top straight away. Before this, both waited. Edwin asked why the card did not change when he selected the project.

The cause was in TASK-0724's change. Opening a project (`openWorkspace`) recorded when it was opened and redrew the workspace rail, but it never redrew the Projects panel. The panel caught up only when something else redrew it, or at its 30-second check (`tickTemperatures`). That check compares only which cards are shown and in what order, so when the opened project was already first, its outline could wait longer still.

Opening a project now redraws the panel in the same step. If the project fails to open, the panel is redrawn again so no card keeps the outline.

## Risk scan

No new dependency, file, variable or contract. One extra redraw of a short list per project switch.

## Verification

- `desktop/tests/project-cards.test.mjs` gains a test that `openWorkspace` redraws the panel after marking the project open and before waiting for its sidecar, and again on failure. Removing either redraw fails it.
- Desktop 339 passed. The Python suite was not rerun: no Python changed. The name guard (`test_release_test_names.py`) passed.

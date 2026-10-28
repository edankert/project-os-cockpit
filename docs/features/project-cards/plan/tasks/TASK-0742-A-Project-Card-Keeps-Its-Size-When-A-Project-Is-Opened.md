---
type: "[[task]]"
id: TASK-0742
aliases: ["TASK-0742"]
title: "A project card keeps its size when a project is opened, and a failed digest read keeps the need-you line"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"Is the status correct now? Please review the current project cards (I don't know why your-applications.com have a full dot for instance) Also, the needs you line seem to disappear and appear again for some of the projects making the card jump.\""
  - "Edwin, 2026-10-28: \"The cards also sometimes jump / change size when selecting ...\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health]]"]
tests: []
---

# A project card keeps its size when a project is opened

Opening a project made its card in the Projects panel change size twice. The open project's card reads the right pane's session, so that its workers match the worker cards (TASK-0715). But at the moment a project is opened, the right pane still holds the previous project's session. A moment later it is cleared while the new project's sidecar answers. So the card first showed the previous project's workers and cost, then no workers at all, and then its own. Each step can add or remove lines.

Now the open project's card reads the right pane's session only once that session is the open project's own. Until then it shows what it showed before it was opened.

The since-line ("3 need you · 144 status changes · since 3d ago") could also change or vanish for a project with a running sidecar. The sidecar's digest says it is unavailable when its `git log` fails or times out, and gives no counts then. The panel took that as zero changes, so the line lost its count or went until the next good read. Now a digest that says it is unavailable is ignored, and the line keeps its last reading.

## Definition of Done

- [x] The open project's card reads the right pane's session only when that session was read for the open project; before that it reads the fleet's row, as an unopened card does. *Evidence:* `stripSessionWs` is set in `showWorkerCards` to the project the session was read for; `cardRow` uses the right pane's session only when it equals the card's project. `refreshAgentSnapshot` drops a reading that lands after a switch.
- [x] A digest the sidecar reports as unavailable leaves the last digest in place. *Evidence:* `refreshDigests` returns before `digests.set` when `available === false`.
- [x] Tests cover both; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `project-cards.test.mjs`: the open-card assertions in "a failed CI run is the red ✕…", "a digest the sidecar reports as unavailable keeps the last since-line", "a session reading that lands after a switch…". 4 mutations each fail a test. Desktop 357 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261028-A-Project-Card-Keeps-Its-Size-When-A-Project-Is-Opened]].

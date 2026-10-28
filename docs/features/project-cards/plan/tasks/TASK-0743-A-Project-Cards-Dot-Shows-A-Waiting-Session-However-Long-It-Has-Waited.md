---
type: "[[task]]"
id: TASK-0743
aliases: ["TASK-0743"]
title: "A project card's dot shows a waiting session however long it has waited, and the open ring goes"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"Is the status correct now? Please review the current project cards (I don't know why your-applications.com have a full dot for instance)\""
  - "Edwin, 2026-10-28, on the review and its suggested changes: \"Go ahead with the suggested changes\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0740-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot]]", "[[TASK-0741-An-Old-Reading-Is-An-Open-Grey-Dot-And-One-Missed-Read-Changes-Nothing]]"]
tests: []
---

# A project card's dot shows a waiting session however long it has waited

Edwin asked whether the dots were right, and they were not. Your Sudoku had a Claude session waiting for him since the night before, and its dot was the same filled grey as your-applications.com, which had no session at all. Your Trainer, edankert.com and articles each had a session waiting, and their dots were open rings, which looked weaker than the dot of the one project with nothing running.

There were two causes:

- **The dot was coloured only while the session was "warm".** Claude caches a session's recent context for about an hour. After that, the card treated a waiting session as inactive and drew it grey, as the rail icons do (ISS-0105).
- **The ring (TASK-0741) meant "this is an old reading", and that was wrong for the dot.** The shell reads every project's session state from `.cockpit/agent-state.json` in the project folder, with or without a sidecar. So the cockpit knows the state now, not only from the last reading.

Now the dot follows the session's state however long it has waited. A session that is working, waiting for you or needs you has its colour at any age: blue, amber or red. Amber and red pulse only in the first hour, as they did before; after that they are steady. A finished turn or an error has its colour only in the first hour, as before. Otherwise the dot is filled grey, meaning no session is at work. The ring is gone.

A state file can still say "waiting" after its Claude process was killed. When the project's sidecar is running and says no session is running, the card believes the sidecar and the dot is grey. A project with no sidecar shows the file's state until it is opened. The rail keeps its rule.

## Definition of Done

- [x] A busy, waiting or needs-you session colours the dot at any age; a finished turn or an error only while warm; anything else is filled grey. *Evidence:* `buildAttentionRow` adds `agent-<state>` when the state is warm, or when it is busy, waiting or needs-input at any age; idle, done and error when cold get no colour.
- [x] A running sidecar that says no session is live makes the dot grey, whatever the state file says. *Evidence:* `sidecarSaysNone` (the card row's facts live, the session known and none) blocks a cold state; a warm one still colours the dot.
- [x] The open ring and its rule are gone. *Evidence:* the `is-kept` code in `buildAttentionRow` and `.ws-attention-dot.is-kept` in `renderer.css` are removed.
- [x] Drawn in the live harness at the panel's real width. *Evidence:* four projects at 239 px: a session waiting 10 h amber, one waiting 25 min amber, project-os-cockpit blue, project-os-dev filled grey; no ring.
- [x] Tests cover the colours by age, the sidecar's word and the missing ring; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `project-cards.test.mjs`, "the dot follows the session however long it has waited". 7 mutations: 6 fail a test; the seventh draws the same grey. Desktop 357 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261028-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited]].

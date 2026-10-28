---
type: "[[task]]"
id: TASK-0744
aliases: ["TASK-0744"]
title: "The since-line stays when a project is opened and at start-up"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"Also the needs you/history line still appears and disappears.\""
  - "Edwin, 2026-10-28: \"It only happens when starting up and when selecting the projects.\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0742-A-Project-Card-Keeps-Its-Size-When-A-Project-Is-Opened]]"]
tests: []
---

# The since-line stays when a project is opened and at start-up

A project card's since-line ("3 need you · 10 status changes · since 85d ago") went away for up to 30 s when the project was opened, and came back. After a restart, the lines arrived late. TASK-0742 fixed one cause, an unavailable digest read as zero, but the line still went.

The cause: a project with no sidecar gets its since-line from the shell's background pass, which reads every such project every 10 minutes. Opening a project starts its sidecar. The shell then replaced the project's row with the sidecar's validation row, which has no since-line counts. The card then waited for the renderer to ask the new sidecar, which it does at most every 30 s. Watched on Edwin's screen at 10:19: five projects opened in seven seconds, and the three of them without their own reading yet lost the line together.

At start-up, every card waits for the first reads: the sidecars' after 30 s, the background pass's after it has run, which takes minutes.

Now:

- the shell keeps the background pass's counts on a project's row when its sidecar takes over the row, until the sidecar's own counts arrive;
- the renderer asks a sidecar for its counts as soon as the sidecar says it is ready, not at the next 30 s turn;
- the renderer remembers each card's last counts in the window's storage, and shows them after a restart until a new reading arrives.

## Definition of Done

- [x] A row the sidecar's validation replaces keeps the previous row's counts. *Evidence:* `keepDigest` in `fleet-health.ts`, used where the first validation fetch and each `cockpit:validation` event write the row.
- [x] A sidecar that says it is ready is asked for its counts at once. *Evidence:* the `ready` case of the sidecar event handler calls `refreshDigests(true)` and repaints the panel.
- [x] Each card's last counts are kept across a restart and shown until a new reading arrives; storage that fails or holds rubbish changes nothing. *Evidence:* `digestFor` remembers each reading with `rememberDigest` in `cockpit.cardDigests` and falls back to `savedDigests`; `loadSavedDigests` drops malformed entries, and both catch storage errors.
- [x] Tests cover all three; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `fleet-health.test.mjs` "a sidecar taking over a row keeps the background pass's since-line counts"; `project-cards.test.mjs` "each card's last since-line counts survive a restart…". 10 mutations each fail a test. Desktop 359 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261028-The-Since-Line-Stays-When-A-Project-Is-Opened-And-At-Start-Up]].

## After close-out

2026-10-28: the Python guard `tests/test_view_landings.py::test_a_live_digest_beats_the_cold_one_and_absence_beats_neither` read `digestFor`'s old wording and failed; only the desktop tests had been run at close-out. It now matches the new code and keeps both of its promises: a live digest beats the cold one, and no reading falls back only to the card's last real one, never to zeroes.

---
type: "[[task]]"
id: TASK-0729
aliases: ["TASK-0729"]
title: "From start-up, a project you have not opened shows its CI and test result, and a project whose terminal is running Claude Code or Codex has its sidecar started so its session shows"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'I think we need to show the ci information and the active session even if the project has not been selected (so we need to gather this information at start-up and show this info)'"
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "M"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# Unopened projects show their CI and their running session from start-up

A project card's CI, tests and workers come from the project's sidecar (`refreshProjectFacts` reads `/api/cockpit/project-row`, `/runtime` and `/state`). A sidecar starts only when you open the project. After a restart, the cockpit's terminals survive in the `tmux -L cockpit` server with their Claude Code sessions still running, but those projects have no sidecar until opened. So their cards show no CI and no workers, and their sessions' hooks have nothing to report to.

## Definition of Done

*Rewritten 2026-10-27 at Edwin's word, before any code: "You should not need to start up a full sidecar for each of them, just keep the last information somewhere like we already do for other info." The first draft started a sidecar for each project whose terminal ran an agent.*

- [x] **The last facts are kept.** Each time the shell reads a project's facts live (CI, tests, session, sidecar staleness), it saves them in the app's data folder with the time they were read. At start-up it loads them, so every project's card shows what was last known before any project is opened. *Evidence:* `savedFactsJson` and `loadSavedFacts` in `ipc/project-facts.ts`; `fleet-health.ts` saves on every change and loads before the first pass.
- [x] **A project with no sidecar keeps its last facts.** Until now its facts became unknown at the next 15-second refresh; now the saved ones stay until a live read replaces them. *Evidence:* `carryFacts`: a live read wins; otherwise the last facts stay, `live: false`, with no claim about a sidecar.
- [x] **CI and tests are refreshed from disk.** The cold pass (`fleet_validate`, at start-up and every 10 minutes, for each project with no sidecar, one Python run for all of them) also reports each project's CI and test facts, read from `.project-os/ci/latest.json` and `.project-os/runs/` exactly as `project_row.health_fact` reads them. Those replace the saved CI and tests, which may be older. *Evidence:* `fleet_validate.summarise` adds `health` from `project_row.health_fact`; the shell keeps it in `coldHealth` and lays it over the kept facts. your-trainer, unopened: "CI Android Tests, link-check · 2 d" failed, "tests 2/2".
- [x] **A saved session says how old it is.** A session read from the saved facts is not claimed as live now: the card names the time it was last seen. *Evidence:* `projectHealth` appends "last seen 25 min ago" to a kept session's summary; a kept session over 12 hours old is dropped.
- [x] No sidecar is started for a project you have not opened. *Evidence:* a source test asserts `fleet-health.ts` names no sidecar start.
- [x] Tests: the cold pass's facts; saving and loading; a project without a sidecar keeping its facts; a saved session marked with its age. The capability register says so. *Evidence:* `project-health.test.mjs`, 6 new tests; `test_fleet_validate.py`, 1 new test; 13 mutations each failed a test. Desktop 338 passed, pytest 2407 passed. Register: dated lines on `shell.fleet.project-health` and `shell.projects.panel`; [[CHG-20261027-Unopened-Projects-Show-Their-Last-CI-Tests-And-Session]].

## Notes

- Without a sidecar, a running session's hooks have nowhere to report, so its saved state goes on describing the moment the cockpit last saw it. Opening the project starts its sidecar and the live reading takes over.

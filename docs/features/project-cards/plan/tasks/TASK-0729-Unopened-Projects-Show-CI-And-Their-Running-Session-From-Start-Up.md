---
type: "[[task]]"
id: TASK-0729
aliases: ["TASK-0729"]
title: "From start-up, a project you have not opened shows its CI and test result, and a project whose terminal is running Claude Code or Codex has its sidecar started so its session shows"
status: doing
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

- [ ] **CI and tests from the cold pass.** The cold pass (`fleet_validate`, run at start-up and every 10 minutes for each project without a sidecar) also reports each project's CI and test fact, read from `.project-os/ci/latest.json` and `.project-os/runs/` exactly as the sidecar's `health_fact` reads them. A project's card shows them without being opened.
- [ ] **A running session gets its sidecar.** At start-up, and when the cold pass runs, each project whose cockpit terminal (`tmux -L cockpit`, session `cockpit-<id>`) has Claude Code or Codex running in it, and that has no sidecar, has its sidecar started in the background. Its session's hooks then report, and its card shows its workers.
- [ ] **A background start is not an opening.** It does not set the project's `lastOpened`, switch the window, or take the screen.
- [ ] Tests: the cold pass's CI and test fact; which terminals count as running an agent; a background start leaving `lastOpened` alone. The capability register says so.

## Notes

- Starting a sidecar for every project costs about 1 GB (77 to 131 MB each, 11 projects); starting one only where an agent is running keeps it to the projects with something to say.


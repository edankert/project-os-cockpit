---
type: "[[change]]"
id: CHG-20261027-Unopened-Projects-Show-Their-Last-CI-Tests-And-Session
title: "A project you have not opened shows its CI, tests and last known session from start-up, kept and saved by the shell, with no sidecar started"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0729-Unopened-Projects-Show-CI-And-Their-Running-Session-From-Start-Up]]"]
commit: "4627f7d"
pr: ""
impacts: ["desktop/src/ipc/project-facts.ts", "desktop/src/ipc/fleet-health.ts", "desktop/src/renderer/project-health.ts", "src/project_os_cockpit/fleet_validate.py"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Shell-Gathers-Each-Projects-Health-Line-And-Workers]]"]
---

# Unopened projects show their last CI, tests and session

## Summary

A project you have not opened now shows its CI, its latest test run and its last known session on its card, from the moment the cockpit starts. Until now, those came only from the project's sidecar. A sidecar starts only when you open the project, so after a restart most cards had no CI and no workers.

Three things changed, and none of them starts a sidecar:

- **The shell keeps each project's last facts.** A project with no sidecar keeps what was last read, instead of dropping to unknown at the next 15-second refresh.
- **The facts are saved.** Every change is written to `project-facts.json` in the app's data folder, and the file is loaded at start-up, before the first refresh. This follows Edwin's word: "just keep the last information somewhere like we already do for other info."
- **The cold pass reads CI and tests from disk.** The cold pass already ran at start-up and every 10 minutes for each project without a sidecar. It now also reports the project's CI and test facts, read from `.project-os/ci/latest.json` and `.project-os/runs/` exactly as an open project's sidecar reads them. Those replace the kept CI and tests. On the first run, your-trainer, unopened, read "✕ CI Android Tests, link-check · 2 d" and "✓ tests 2/2".

## A kept session is not claimed as live

Without a sidecar, a running session's hooks have nowhere to report. Its kept state therefore describes the moment the cockpit last saw it. The card says so: "2 workers · main · Edit FEAT-0163.md · last seen 25 min ago". A kept session more than 12 hours old is dropped. Opening the project starts its sidecar, and the live reading takes over.

A kept reading never says "restart to update", because there is no sidecar to restart.

## Risk scan

One new file, `project-facts.json`, in the app's data folder beside its other state. It holds what the cards already show: CI and test wording, and each session's agents and costs. It is written only by the shell, and a damaged file is ignored and rewritten. No new dependency, variable or credential, and no added runtime: the cold pass reads two small files per project.

## Verification

- **Tests:** desktop 338 passed; pytest 2407 passed, 17 skipped.
  - `desktop/tests/project-health.test.mjs` gains 6 tests: kept facts not live and keeping their read time; a live read winning; the cold pass replacing the kept CI and tests but never a live reading; a session over 12 hours dropped; saving and loading back as not live, with unreadable files ignored; "last seen" on a kept session only; and the shell loading the saved facts before the first pass without starting a sidecar.
  - `tests/test_fleet_validate.py` gains a test that the cold pass's `health` is `health_fact` on the same files, unknown when there is nothing to read.
- **Mutations:** 13 mutations each failed a test, across keeping, the cold pass, saving, loading and the "last seen" wording.
- **Not seen in the app yet:** the main process changed, so the running cockpit needs a restart to show it.

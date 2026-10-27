---
type: "[[task]]"
id: TASK-0714
aliases: ["TASK-0714"]
title: "The shell gathers each project's health line, workers and cost: CI, the live test run, files not committed, commits not pushed, whether its sidecar needs a restart, and its workers' total cost"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health]]"]
related: []
tests: ["[[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
---

# The shell gathers each project's health line, workers and cost: CI, the live test run, files not committed, commits not pushed, whether its sidecar needs a restart, and its workers' total cost

New data: one record per project with everything its card shows, gathered in the shell from facts it already polls. Needs no answer from Edwin.

## Definition of Done

- [x] For every workspace, the shell holds: the latest CI state, the live test run, the count of files not committed, the count of commits not pushed, whether the sidecar is older than the cockpit (FEAT-0169, decision 2), the workers with their colours, the total cost of the workers, and a one-line summary of the workers. *Evidence:* each fleet-health row carries `facts` (`ipc/project-facts.ts`) beside its git counts, and `projectHealth` (`renderer/project-health.ts`) turns the row into workers, cost, summary and health line. Decision 2 is `/api/cockpit/runtime`'s `sidecar_stale`: every workspace's sidecar runs the cockpit's own package, and the flag compares its start time with that package's newest `.py` file.
- [x] Each value is read from where it lives now (the sidecar's CI and test-run readings, `ipc/fleet-health.ts`, each sidecar's `/api/cockpit/state`); none is computed twice. *Evidence:* CI and tests come from the new `health` block of `/api/cockpit/project-row`, read from the same CI file and run file as the strip's facts; git from fleet-health's own map; colours and costs from `workerCards`. The test checks only the three routes are read.
- [x] An unknown value is unknown, never 0. *Evidence:* no sidecar or no answer gives `live: false` and every fact `null`; a failed state read keeps `sessionKnown: false`; a missing `sidecar_stale` is `null`; a workflow that never finished is not green; no cost reading is `''`, not `$0.00`. Each has a mutation that fails a test.
- [x] It is served to the renderer over the IPC the activity panel already uses. *Evidence:* `fleetHealth()` composes `facts` into each row, so it rides `fleet:health`; `refreshProjectFacts` runs every 15 s and notifies only when a card would change.
- [x] Tests: a record from fixtures; a sidecar older than the cockpit; an unreachable sidecar giving unknowns. *Evidence:* `desktop/tests/project-health.test.mjs`, 6 tests; `tests/test_project_row.py` gains 4 for the `health` block. 25 mutations each failed a test.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the health line per project, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* `shell.fleet.project-health` is new, `api.read.project-row` gains a dated line, with a log line; [[CHG-20261027-The-Shell-Gathers-Each-Projects-Health-Line-And-Workers]].

## Steps

- [x] Read how `#ws-attention` gets its rows today, and `fleet-health.ts`.

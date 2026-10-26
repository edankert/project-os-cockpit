---
type: "[[task]]"
id: TASK-0714
aliases: ["TASK-0714"]
title: "The shell gathers each project's health line, workers and cost: CI, the live test run, files not committed, commits not pushed, whether its sidecar needs a restart, and its workers' total cost"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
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

- [ ] For every workspace, the shell holds: the latest CI state, the live test run, the count of files not committed, the count of commits not pushed, whether the sidecar is older than the cockpit (FEAT-0169, decision 2), the workers with their colours, the total cost of the workers, and a one-line summary of the workers.
- [ ] Each value is read from where it lives now (the sidecar's CI and test-run readings, `ipc/fleet-health.ts`, each sidecar's `/api/cockpit/state`); none is computed twice.
- [ ] An unknown value is unknown, never 0.
- [ ] It is served to the renderer over the IPC the activity panel already uses.
- [ ] Tests: a record from fixtures; a sidecar older than the cockpit; an unreachable sidecar giving unknowns.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the health line per project, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read how `#ws-attention` gets its rows today, and `fleet-health.ts`.

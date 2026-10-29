---
type: "[[task]]"
id: TASK-0784
aliases: ["TASK-0784"]
title: "A sidecar started beside another never takes its port or answers for it"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Found by the main session on 2026-10-29: the desktop suite failed in two of four full runs, with 'failed' instead of 'ready' or 403 instead of 404."]
parent: "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]", "[[RISK-0016-A-Sidecar-For-Every-Live-Session-Multiplies-Processes]]"]
tests: []
---

# A sidecar started beside another never takes its port or answers for it

Two sidecars started at the same moment can be given the same port. The shell asks `portfinder` for a free port, and Python binds it some time later. Whichever process binds second exits. If the first one answers `/healthz` before the second exits, the shell takes the other sidecar for its own. Its requests then carry the wrong secret, and the sidecar refuses them with 403.

This showed up as a flaky desktop test (`a spawned sidecar gets its secret on stdin and requires it`): it failed in two of four full Python runs on 2026-10-29, with "failed" instead of "ready" once and 403 instead of 404 once. TASK-0755 now starts one sidecar for every project with a live Claude session at the same moment, so the running app can hit the same race.

## Definition of Done
- [x] `/healthz` returns the server's process ID as `pid` (`test_healthz_returns_service_identity`).
- [x] The shell treats a sidecar as ready only when `/healthz` returns the process ID of the child it started. Another sidecar answering on the same port does not count.
- [x] A child that exits before it is ready, or finds its port held by another process, is started again on a newly chosen port, up to three tries. After the third try the shell reports `failed` as before.
- [x] Tests: the health check refuses a server with another process ID, and a lost port is retried. Each test fails with its part of the change reverted.

## Evidence
- `desktop/tests/shell-secret.test.mjs`: "a sidecar given a port another sidecar holds is not fooled by its health check and starts on a new port" hands the first try a port held by a fake sidecar that answers `/healthz` as the cockpit with another process ID. The shell starts a second child on a new port, and the secret it holds is accepted there. "a health check counts only the process the shell started" covers `healthOf`.
- Removing the process ID comparison from the built `sidecar.js` fails both tests; setting `SPAWN_TRIES` to 1 fails the first. The rebuilt file passes all four tests in the file.
- A try that loses its port now sends no `exited` event; only the child the shell keeps reports its exit.

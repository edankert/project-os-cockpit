---
type: "[[change]]"
id: CHG-20261029-M-Two-Sidecars-Started-Together-No-Longer-Share-A-Port
title: "Two sidecars started at the same moment no longer share a port: the shell accepts only the process it started, and a sidecar that loses its port starts on another"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0784-A-Sidecar-Started-Beside-Another-Never-Takes-Its-Port-Or-Its-Health-Check]]"]
commit: "f715919"
pr: ""
impacts: ["desktop/src/ipc/sidecar.ts", "src/project_os_cockpit/server.py"]
platforms: []
issues: []
features: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[RISK-0016-A-Sidecar-For-Every-Live-Session-Multiplies-Processes]]"]
---

# Two sidecars started together no longer share a port

**What Edwin sees.** Nothing, when it works. Before this change, opening the cockpit with several live Claude sessions could leave a project showing "sidecar exited before becoming healthy". Worse, a project could be attached to another project's sidecar, whose secret is different, so every signed answer was refused with 403.

**Why it happened.** The shell asks `portfinder` for a free port and then starts Python, which binds the port a moment later. Two sidecars started together could be given the same port. The second to bind exits. If the first answered `/healthz` before the second exited, the shell took it for its own.

**What changed.**
- `GET /healthz` returns the server's process ID as `pid`.
- The shell treats a sidecar as ready only when `/healthz` returns the process ID of the child it started.
- A child that exits before it is ready is started again on a newly chosen port, up to three tries. After the third, the shell reports `failed` as before. A try that lost its port sends no `exited` event.

**Found by** the desktop test `a spawned sidecar gets its secret on stdin and requires it`, which failed in two of four full Python runs on 2026-10-29.

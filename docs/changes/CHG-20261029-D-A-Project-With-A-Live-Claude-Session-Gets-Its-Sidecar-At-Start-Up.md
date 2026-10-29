---
type: "[[change]]"
id: CHG-20261029-D-A-Project-With-A-Live-Claude-Session-Gets-Its-Sidecar-At-Start-Up
title: "A project with a live Claude session gets its sidecar at start-up, so its card can answer its prompts before it is opened"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]"]
commit: "9e3af22"
pr: ""
impacts: ["desktop/src/ipc/live-sessions.ts", "desktop/src/ipc/sidecar.ts", "desktop/src/ipc/terminal.ts", "desktop/src/main.ts", "desktop/tests/live-sessions.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[RISK-0016-A-Sidecar-For-Every-Live-Session-Multiplies-Processes]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# A project with a live Claude session gets its sidecar at start-up

## Summary

After a restart, a project whose terminal still runs Claude now gets its sidecar within a few seconds, without being opened. Its permission prompts reach its card on the left, so they can be answered there. Before, a project got its sidecar only when opened, so its prompts went straight to its terminal.

## What changed

- Four seconds after start-up, and every 30 seconds after, the shell finds the cockpit terminals that run Claude and starts the sidecar of each project that has none, one at a time.
- A sidecar started this way does not open the project or change the page on screen. Opening the project later uses it.
- A project with no live Claude session, or one running Codex, gets no sidecar.

## Cost

Each extra sidecar uses 35 to 50 MB. Eight started in about 1.1 s in total, after the open project's own sidecar was ready, so the first page is not slowed (RISK-0016).

## Verification

`desktop/tests/live-sessions.test.mjs`: which projects are chosen from a process table shaped like the real one, and a real Python sidecar started in the background that is reused, not respawned, when the project is opened. Four mutations each fail a test. The walk in TST-0107 waits for the restarted cockpit.

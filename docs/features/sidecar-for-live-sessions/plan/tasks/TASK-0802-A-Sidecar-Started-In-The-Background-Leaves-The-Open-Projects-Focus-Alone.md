---
type: "[[task]]"
id: TASK-0802
aliases: ["TASK-0802"]
title: "A sidecar started for a live session in the background leaves the open project's cockpit focus alone"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["The agent pre-walk of TST-0107 on 2026-10-29, through the shell's built sidecar.js and agent-focus.js with real sidecars on scratch projects"]
parent: "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
effort: "XS"
due: ""
depends: []
blocks: []
related: ["[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]", "[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
tests: ["[[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
---

# A sidecar started in the background leaves the open project's focus alone

After a restart, `cockpit focus` in the project on screen stopped moving the window, and `cockpit focus` in another project's terminal moved it instead. The shell starts a sidecar for every project with a live Claude session about four seconds after start-up (TASK-0755). Each of those starts moved the window's focus subscription to the new sidecar, because the subscription is one per window and the background start re-subscribed the window.

## Definition of Done
- [x] Starting a sidecar in the background does not subscribe the window to that sidecar's focus events; the open project's subscription stays.
- [x] Opening that project later subscribes the window to it, as before.
- [x] A test in `desktop/tests/live-sessions.test.mjs` fails without the fix.

## Steps
- [x] Reproduce through the built `sidecar.js` and `agent-focus.js` with two real sidecars.
- [x] Skip `subscribeAgentFocus` in `spawnSidecar` when `background` is set.
- [x] Add the test; break the fix on purpose and see it fail.

## Notes
How it was found. The pre-walk opened scratch project A, then started project B's sidecar in the background, as the shell does for a live session. `cockpit focus FEAT-0001` in A then reached the window zero times, where it reached it once before B started. `cockpit focus FEAT-0172` in B reached the window once. The window's handler navigates the project on screen to the path it is given, so B's focus would open B's path inside A.

Cause: `subscribeAgentFocus` in `desktop/src/ipc/agent-focus.ts` keeps one subscription per window and drops the window's previous one first. `spawnSidecar` in `desktop/src/ipc/sidecar.ts` called it on every successful start, background starts included.

A project that is not on screen had no focus subscription before FEAT-0171 either: switching projects moves the one subscription to the project opened. So skipping it for a background start keeps that rule.

## Result (2026-10-29)

- `spawnSidecar` subscribes the window to the new sidecar's focus events only when the project is being opened. A background start still sets the instrumentation URL, refreshes the other projects' counts, watches the project's approvals and tells the window the sidecar is ready.
- Test: "a sidecar started in the background leaves the open project's focus subscription alone" in `desktop/tests/live-sessions.test.mjs`. It opens A, starts B in the background, and asserts that the window's subscription is still A's; then it opens B and asserts that the subscription is B's. With the fix removed it fails at the first assertion.

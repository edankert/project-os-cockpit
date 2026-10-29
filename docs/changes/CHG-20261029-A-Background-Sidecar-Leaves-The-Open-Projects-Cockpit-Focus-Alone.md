---
type: "[[change]]"
id: CHG-20261029-A-Background-Sidecar-Leaves-The-Open-Projects-Cockpit-Focus-Alone
title: "After a restart, cockpit focus in the project on screen moves the window again, and another project's cockpit focus no longer does"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0802-A-Sidecar-Started-In-The-Background-Leaves-The-Open-Projects-Focus-Alone]]"]
commit: "5544f7b"
pr: ""
impacts: ["desktop/src/ipc/sidecar.ts", "desktop/tests/live-sessions.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]", "[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
---

# A sidecar started in the background leaves the open project's cockpit focus alone

After a restart, `cockpit focus` in the project on screen moves the window again. Until this change it stopped doing so about four seconds after start-up, and `cockpit focus` in another project's terminal moved the window instead.

**What Edwin sees.** The shell starts a sidecar for every project whose cockpit terminal runs Claude (FEAT-0171). Each of those starts took over the window's one focus subscription. So after a restart the window followed the last project started in the background, not the one on screen. A focus from that project opened its note's path inside the project on screen. Now only opening a project moves the window's subscription, as before FEAT-0171.

**What changed.** `spawnSidecar` in `desktop/src/ipc/sidecar.ts` calls `subscribeAgentFocus` only when the project is being opened. A background start still tells the window the sidecar is ready, watches the project's approvals and points the instrumentation at it.

**Found by** the agent pre-walk of TST-0107, through the shell's built `sidecar.js` and `agent-focus.js` with real sidecars on two scratch projects.

**Tests.** A new test in `desktop/tests/live-sessions.test.mjs` opens A, starts B in the background, and checks that the window still follows A; then it opens B and checks that the window follows B. It fails without the change. The desktop suite passed 496 of 496.

The capability register is unchanged: this restores what `cockpit focus` did before FEAT-0171, and adds nothing.

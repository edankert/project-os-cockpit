---
type: "[[change]]"
id: CHG-20261029-O-A-Signed-Write-Is-Always-Edwins-And-A-Framed-Page-Never-Has-The-Sidecars-Origin
title: "A write from the cockpit window is always recorded as Edwin's, whatever it names; a page on a rebound name or a framed file opened as a tab can no longer write; Claude is found however ps shows it"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0785-The-Reviews-Findings-Are-Fixed]]", "[[TASK-0786-The-Reviews-Findings-Are-Fixed]]"]
commit: "1985110"
pr: ""
impacts: ["src/project_os_cockpit/server.py", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/release-test.ts", "desktop/src/ipc/live-sessions.ts"]
platforms: []
issues: []
features: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]", "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]]", "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]", "[[REQ-0028-Evidence-Names-Its-Witness]]"]
---

# A signed write is always Edwin's, and a framed page never has the sidecar's origin

A write the cockpit window sends is now recorded under Edwin's Mac username whatever name its body gives. Before, a write carrying the shell's secret was recorded under any name it chose. These are the fixes from the first independent review of FEAT-0170 and FEAT-0171.

**What Edwin sees.**
- An acceptance tick reads `evidence: accepted in cockpit run (user:edwin, 2026-10-29)`. It used to read `accepted in cockpit run, user:edwin, 2026-10-29 (user:edwin, 2026-10-29)`, with the first name taken from the window's local storage.
- A project whose terminal runs Claude Code as `~/.local/share/claude/versions/2.1.312`, or as `node …/@anthropic-ai/claude-code/cli.js`, now gets its sidecar at start-up like one that runs `claude`.

**What changed in the sidecar** (`src/project_os_cockpit/server.py`).
- `_who` returns `user:<OS username>` for every write that carries the shell's secret, and ignores the body's `actor`, `reviewer`, `by` and `runner`. The exception for `agent:principal` is gone: no caller that holds the secret sends it. The approve route still refuses a signed answer whose body names an agent other than the principal (FEAT-0159's promise), so a body can get an answer refused but never renamed.
- A write with an `Origin` header is accepted only when its `Host` is `localhost` or an IP address and matches the `Origin`. A DNS name never passes. This stops DNS rebinding (a page on `evil.example` whose name is re-pointed at 127.0.0.1). A write with no `Origin` is still accepted.
- Every `/framed/` file carries `Content-Security-Policy: connect-src 'self'; sandbox allow-scripts`. A framed file opened as a tab or window, outside a frame, now has an opaque origin, so its writes are refused like a framed page's. Inside the cockpit's frames nothing changes: they already use `sandbox="allow-scripts"`.

**What changed in the window.** No page sends a name. The release test's picture attach and the acceptance run's four writes stopped sending `actor`, and `loadDispatchActor()` is gone.

**What changed in the shell** (`desktop/src/ipc/live-sessions.ts`). The process table is read with each command line (`ps -o command=`), and `isClaudeCommand` accepts the launcher, the installed version and an npm install run by node.

**Recorded, not changed.** The shell's `sidecar:write` channel sends the secret on any `/api/` route the window's page names, approvals included. [[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command|RISK-0013]] now records this, with the limit that holds: a frame inside the window cannot use the channel.

**Tests.** `tests/test_who_answered.py` (12), `tests/test_write_origin.py` (20, one in Electron), `tests/test_answerable_approval_promises.py`, `desktop/tests/live-sessions.test.mjs` (4). Ten mutations (breaking one fix on purpose) each fail a test. The three desktop files that start sidecars passed together five runs out of five.

---
type: "[[task]]"
id: TASK-0753
aliases: ["TASK-0753"]
title: "A page framed in the cockpit cannot make a write the sidecar accepts"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D8"]
parent: "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
effort: "S"
due: ""
depends: []
blocks: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"]
related: ["[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]", "[[ADR-0042-What-May-Be-Framed]]", "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"]
tests: ["[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
---

# A page framed in the cockpit cannot make a write the sidecar accepts

## Definition of Done
- [ ] Every POST route guarded by `_require_loopback` refuses a request whose `Origin` is `null` or names another origin, or whose `Sec-Fetch-Site` is `cross-site`, before reading the body.
- [ ] A file served for framing carries a Content-Security-Policy that forbids it from connecting to the sidecar (`connect-src 'none'` or narrower), unless an ADR says otherwise.
- [ ] A test sweeps every guarded POST route in the dispatch table, as `tests/test_write_content_type.py` does, so a new route without the check fails.
- [ ] A test in Electron (or the desktop harness) frames a page with `sandbox="allow-scripts"` that posts to its own sidecar with each no-preflight content type and with `application/json`; the note is unchanged in every case.
- [ ] Every client in ISS-0301's table (renderer, sidecar page, `cockpit` CLI, agent hook forwarders, dispatch queue, project-os-deck) still writes. A client that sends no `Origin` (curl, Python) is not refused by this check.
- [ ] ISS-0301 records what was done and stays `open` until Edwin has seen it (ISS-0313); then it is `fixed`.

## Steps
- [ ] Read ISS-0301's "What this does NOT fix" list and RISK-0008.
- [ ] Add the origin check beside `_require_json_content_type` in `src/project_os_cockpit/server.py`.
- [ ] Add the Content-Security-Policy header to the framed-file response.
- [ ] Write the route sweep and the framed-page test; run each with the change reverted to see it fail.
- [ ] Re-read RISK-0008 against the result and correct its wording if it is now wrong.

## Notes
The secret on Edwin-only routes is [[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered|TASK-0754]]. This task is the cheap layer that also stops writes the secret does not cover, such as an agent-allowed route posted from a framed page.

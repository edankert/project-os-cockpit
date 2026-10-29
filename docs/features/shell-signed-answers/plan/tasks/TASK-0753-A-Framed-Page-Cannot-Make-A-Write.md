---
type: "[[task]]"
id: TASK-0753
aliases: ["TASK-0753"]
title: "A page framed in the cockpit cannot make a write the sidecar accepts"
status: done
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
- [x] Every POST route refuses a request whose `Origin` is `null` or names another origin, before reading the body. **Changed:** `Sec-Fetch-Site` is not checked, because the cockpit's own window sends `cross-site` on every write (measured in Electron 32). The check covers every POST route, not only the guarded ones.
- [x] A file served for framing carries a Content-Security-Policy. **Changed:** it is `connect-src 'self'`, not `'none'`. The style guide (`docs/__templates__/design-style-guide.html`, and DES-0002's copy) fetches its stylesheets from its own sidecar inside the frame, and `'none'` would break it in every repo. `'self'` still stops a framed page reaching another project's sidecar or the network; writes to its own sidecar are refused by `Origin`.
- [x] A test sweeps every POST route in the dispatch table, as `tests/test_write_content_type.py` does, so a new route without the check fails.
- [x] A test in Electron (or the desktop harness) frames a page with `sandbox="allow-scripts"` that posts to its own sidecar with each no-preflight content type and with `application/json`; the note is unchanged in every case.
- [x] Every client in ISS-0301's table (renderer, sidecar page, `cockpit` CLI, agent hook forwarders, dispatch queue, project-os-deck) still writes. A client that sends no `Origin` (curl, Python) is not refused by this check.
- [x] ISS-0301 records what was done and stays `open` until Edwin has seen it (ISS-0313); then it is `fixed`.

## Steps
- [x] Read ISS-0301's "What this does NOT fix" list and RISK-0008.
- [x] Add the origin check beside `_require_json_content_type` in `src/project_os_cockpit/server.py`.
- [x] Add the Content-Security-Policy header to the framed-file response.
- [x] Write the route sweep and the framed-page test; run each with the change reverted to see it fail.
- [x] Re-read RISK-0008 against the result and correct its wording if it is now wrong.

## Notes
The secret on Edwin-only routes is [[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered|TASK-0754]]. This task is the cheap layer that also stops writes the secret does not cover, such as an agent-allowed route posted from a framed page.

## Result (2026-10-29)

- `src/project_os_cockpit/server.py`: `_require_own_origin` runs first in `do_POST`; `_serve_framed_file` adds `Content-Security-Policy: connect-src 'self'`.
- `tests/test_write_origin.py`: 7 tests, including one that frames a real page in Electron. Each guard was removed in turn and its tests failed; see ISS-0301 for the detail.
- **Which test proves the Origin check** (review finding 5, [[TASK-0785-The-Reviews-Findings-Are-Fixed|TASK-0785]]). The urllib tests. No request a framed page can send in a browser passes the `Content-Type` guard: a JSON write needs a preflight, the sidecar answers it 501, and the browser never sends the write. So the Electron test cannot show the Origin check stopping a write the other guard would allow. Since TASK-0785 it records which guard answered and requires the Origin check's 403 on every framed write, so removing the check fails it.
- Change note: [[CHG-20261029-B-A-Page-In-A-Frame-Cannot-Write-To-The-Sidecar]].

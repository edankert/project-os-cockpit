---
type: "[[change]]"
id: CHG-20261029-B-A-Page-In-A-Frame-Cannot-Write-To-The-Sidecar
title: "A page in a frame, or on another site, cannot write to the sidecar, and a framed page cannot reach another project's sidecar"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0753-A-Framed-Page-Cannot-Make-A-Write]]"]
commit: "67c9cd1"
pr: ""
impacts: ["src/project_os_cockpit/server.py", "tests/test_write_origin.py"]
platforms: []
issues: ["[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"]
features: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"]
---

# A page in a frame cannot write to the sidecar

## Summary

A page the cockpit shows in a frame can no longer change a note. Every write the sidecar receives from a browser page is refused unless the page was loaded from the sidecar itself. Nothing the cockpit, Deck, the `cockpit` CLI or an agent does is affected.

## What changed

- **The sidecar refuses a write by its `Origin`.** A browser names the page behind a POST in the `Origin` header. A sandboxed frame sends `null` and a page on another site sends its own origin; both now get 403 on every POST route, before the body is read. A request with no `Origin` (the cockpit's window, Node, Python, curl) or with the sidecar's own origin goes through as before.
- **A framed file may connect only to its own server.** `/framed/` responses carry `Content-Security-Policy: connect-src 'self'`. A design page can still fetch from its sidecar, as the style guide does for its stylesheets, but cannot reach another project's sidecar or the network.

## Why

DES-0018 will show an agent's widget in a frame in the bar (D8), and Edwin agreed that ISS-0301 is fixed first. The `Content-Type` check from TASK-0632 already stopped most of these writes; this adds a second, independent check, so either one alone stops a framed page.

## Verification

`tests/test_write_origin.py`: 7 tests. One sends `Origin: null` to every route in the POST dispatch with JSON and with `text/plain`. One frames a real page in a real Electron window; the page tries to tick a box with five content types, `no-cors` and `sendBeacon`, and the box stays unticked while the window's own write lands. Removing the `Origin` check fails three tests; removing the `Content-Type` check as well fails the Electron test too; removing the policy fails its test.

---
type: "[[risk]]"
id: RISK-0023
aliases: ["RISK-0023"]
title: "A local tool page framed with its own origin must never be steered to a sidecar's or the shell's address"
status: open
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]", "[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
likelihood: low
impact: high
mitigation:
  - "The declaration refuses any address that is not 127.0.0.1 or localhost, and any port a sidecar uses (TASK-0840)"
  - "The main process refuses every navigation of the local-tool-page frame to an origin other than the declared one (TASK-0841)"
  - "The frame has exactly allow-scripts, allow-same-origin and allow-modals; no allow-popups, so no new window inherits the shell's preload (TASK-0841)"
  - "tests/test_framing.py and a desktop test fail if the flags change, if allow-same-origin appears on any other frame, or if the origin lock is removed (TASK-0841)"
mitigation_tasks: ["[[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It]]", "[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else]]"]
related:
  - "[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]"
  - "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
tags: [risk, security, render, shell]
---

# A local tool page framed with its own origin must never be steered to a sidecar's or the shell's address

## Description

[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane|FEAT-0188]] frames a project's own local page (a web page its program serves on 127.0.0.1) with `allow-scripts` and `allow-same-origin`. That pair is safe only because the page's origin is neither the shell's (`file://`) nor any sidecar's (`127.0.0.1` on ports 8765 to 8778 today). The flag gives a page the origin of **the address loaded in the frame**, so the hazard is a frame that ends up on a sidecar's address.

Three ways that could happen:

- **The frame is navigated.** The framed page, or a link inside it, sends its own frame to `http://127.0.0.1:8765/`. With `allow-same-origin` the sidecar's page would then run in the frame with the sidecar's origin. A sidecar accepts a write whose `Origin` equals its `Host`, so that page could write to the record.
- **A declaration names a sidecar's port.** A project, or an agent editing its `SNAPSHOT.yaml`, declares `http://127.0.0.1:8765/`. The same result, without any navigation.
- **A new window.** A frame with `allow-popups` could open a window, and the shell's window-open handler allows any 127.0.0.1 window, which then gets the shell's preload and its API.

A smaller, related hazard: when the declared program is stopped, another program on the same port answers instead, and the cockpit frames it with scripts and its own origin. That program gets no more than it has as a browser tab, because the guards above still hold, so it is recorded here and not as its own risk.

## Mitigation

- The declaration check refuses a non-loopback host and every sidecar port ([[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It|TASK-0840]]).
- The origin lock in the main process refuses every navigation of the frame away from the declared origin ([[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else|TASK-0841]]).
- The frame has no `allow-popups`, `allow-top-navigation`, `allow-forms` or `allow-downloads`.
- `tests/test_framing.py` keeps refusing `allow-same-origin` on every other frame, and new tests pin the three flags, the origin lock and the absent preload. Each guard is shown to fail its test when removed.

## Triggers

- A sidecar log line showing a request from `Origin: http://127.0.0.1:<sidecar port>` that the shell did not send.
- Any new flag on the local-tool-page frame, or `allow-same-origin` on any other frame.
- A change to `setWindowOpenHandler` in `desktop/src/main.ts`, or `nodeIntegrationInSubFrames` being set.
- An Electron upgrade that changes `will-frame-navigate`.

## Closing condition

Closes when the tests named in TASK-0841 exist and each has been shown to fail with its guard removed.

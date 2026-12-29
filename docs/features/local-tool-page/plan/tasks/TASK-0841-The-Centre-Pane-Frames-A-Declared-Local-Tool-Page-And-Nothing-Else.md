---
type: "[[task]]"
id: TASK-0841
aliases: ["TASK-0841"]
title: "The centre pane frames a declared local tool page with its own origin, and the frame cannot be sent anywhere else"
status: backlog
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
parent: "[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"
effort: "L"
due: ""
depends: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]", "[[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It]]"]
blocks: ["[[TASK-0842-The-Centre-Pane-Says-So-When-A-Local-Tool-Page-Does-Not-Answer]]", "[[TASK-0843-A-Link-Or-A-Navigator-Entry-Opens-The-Local-Tool-Page-In-The-Centre-Pane]]"]
related: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]", "[[ADR-0042-What-May-Be-Framed]]", "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]", "[[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar]]"]
tests: []
---

# The centre pane frames a declared local tool page with its own origin, and the frame cannot be sent anywhere else

The centre pane shows a declared local page in a frame that lets it run as it does in a browser tab, and nothing more. This is the security change [[ADR-0042-What-May-Be-Framed]] asks to be reviewed as one; the rules are [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page|ADR-0047]] choice 2a, and the hazard is [[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar|RISK-0023]].

## Definition of Done

- [ ] **The frame.** A new centre-pane view frames the declared URL with `sandbox="allow-scripts allow-same-origin allow-modals"` and no other flag. A comment at that attribute says why each flag is there, why the others are absent, and names ADR-0047 and RISK-0023.
- [ ] **Only a declared address.** The view frames only a URL on the open project's checked list (TASK-0840). Any other address shows the reason instead of a frame.
- [ ] **The origin lock.** The main process refuses any navigation of that frame to an origin other than the declared one (Electron's `will-frame-navigate`, or what this Electron version offers). A refused navigation is logged.
- [ ] **No preload.** `nodeIntegrationInSubFrames` stays unset, and `cockpitApi` does not exist inside the frame.
- [ ] **The viewer is untouched.** The `/framed/` route, its header `connect-src 'self'; sandbox allow-scripts`, the viewer's frame and the bar's widget frame are byte-for-byte unchanged.
- [ ] **`tests/test_framing.py`.** It still fails if `allow-same-origin` appears on any frame other than the local-tool-page frame. A new test fails if that frame's flags differ from the three above, and if the origin-lock code or its comment is removed.
- [ ] **Desktop tests.** A test in `desktop/tests/` serves a page on a free local port and shows that: the frame keeps its own origin (a same-origin fetch with a custom header succeeds); `confirm()` opens a dialog; a navigation of the frame to another local port is refused; `cockpitApi` is undefined inside the frame. Each guard is removed once to show its test fails, then restored.
- [ ] **Measured and written down:** whether the frame's `localStorage` survives a restart of the shell. The answer goes in this note's Outcome and, if it does not survive, in the feature's Open questions for Edwin.
- [ ] `.venv/bin/pytest -q` and the desktop suite pass.

## Steps

- [ ] Read the viewer's frame in `desktop/src/renderer/renderer.ts` (`renderViewerPage`) and `tests/test_framing.py`, and copy their shape, not their sandbox.
- [ ] Read `desktop/src/main.ts` `createWindow` and add the origin lock there.
- [ ] Write the view, the lock and the tests.

## Notes

If the origin lock cannot be made to catch every navigation of the frame, stop and go back to Edwin with ADR-0047 choice 2c (a separate Electron view with its own session). Do not ship the frame without the lock.
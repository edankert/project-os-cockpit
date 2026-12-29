---
type: "[[plan]]"
title: "Plan: the cockpit shows a project's own local tool page in its centre pane"
status: draft
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
implements: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
related: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]", "[[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar]]"]
---

# Plan: the cockpit shows a project's own local tool page in its centre pane

## Delivery sequence

0. **Edwin decides [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page|ADR-0047]].** Nothing below starts before that. A choice other than the recommended one changes the task named beside it in the ADR.
1. **[[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It|TASK-0840]]: the declaration.** The sidecar reads `project.local_pages` from its project's `SNAPSHOT.yaml`, refuses a bad entry with a reason, and serves the list to the shell. `sync-snapshot.py` is shown to keep the key.
2. **[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else|TASK-0841]]: the frame.** The centre pane frames a declared page with its three sandbox flags; the main process keeps the frame on the declared origin; the preload stays out. `tests/test_framing.py` learns the two kinds of frame. This is the security change, so it lands before anything links to the frame.
3. **[[TASK-0842-The-Centre-Pane-Says-So-When-A-Local-Tool-Page-Does-Not-Answer|TASK-0842]]: the not-answering panel.** The shell asks the address before framing and shows the address, the start line, Retry and Open in browser.
4. **[[TASK-0843-A-Link-Or-A-Navigator-Entry-Opens-The-Local-Tool-Page-In-The-Centre-Pane|TASK-0843]]: the entry and the links.** The navigator entry, and a note's link to a declared address opening the view.
5. **[[TASK-0844-The-Register-Row-And-Change-Note-For-The-Local-Tool-Page|TASK-0844]]: the register row and the change note.**
6. **system-console adds its entry,** in its own repository, under its own task.
7. **Rebuild and restart the cockpit, then Edwin walks [[TST-0124-The-System-Console-Opens-Inside-The-Cockpit-And-Says-So-When-It-Is-Stopped|TST-0124]].** The rebuild and the restart are Edwin's; no agent stops or restarts the running cockpit.

## Dependencies

- **Hard:** ADR-0047 decided by Edwin.
- **Hard:** TASK-0841 needs TASK-0840's list; TASK-0842 and TASK-0843 need TASK-0841's frame.
- **Hard, outside this repository:** the walk needs system-console's `local_pages` entry.
- **Soft:** project-os documents `project.local_pages` in its template's `SNAPSHOT.md`.
- **Soft:** the independent review of the feature covers the sandbox change (ADR-0042, Consequences).

## Open questions

- Whether a frame's `localStorage` survives a cockpit restart (feature note, Open questions, 2). TASK-0841 measures it.
- Whether Electron's `will-frame-navigate` event fires for every navigation of the frame, including one the page starts with `location.href`. TASK-0841 tests it; if it does not, ADR-0047 choice 2c (a separate Electron view) is the fallback, and that goes back to Edwin.

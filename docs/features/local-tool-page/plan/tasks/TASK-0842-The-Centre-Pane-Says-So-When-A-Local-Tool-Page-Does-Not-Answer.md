---
type: "[[task]]"
id: TASK-0842
aliases: ["TASK-0842"]
title: "The centre pane says so when a declared local tool page does not answer, and Retry tries again"
status: backlog
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
parent: "[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"
effort: "S"
due: ""
depends: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]", "[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else]]"]
blocks: []
related: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]"]
tests: []
---

# The centre pane says so when a declared local tool page does not answer, and Retry tries again

When the declared page does not answer, the centre pane shows a short panel instead of an empty frame or a browser error. This follows [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page|ADR-0047]] choice 4a.

## Definition of Done

- [ ] **Asked first.** Before framing, the main process sends one GET to the declared URL with a two-second timeout and the `Host` header of the declared address. Any HTTP answer counts as answering.
- [ ] **The panel.** When nothing answers, the centre pane shows: "<name> does not answer at <url>." Under it the project's `start` line, a **Retry** button and an **Open in browser** button.
- [ ] **Retry** asks again and shows the page when it answers. **Open in browser** opens the declared URL in the browser.
- [ ] **Another port.** The panel names the declared address, so a program started on another port reads as a mismatch. No guessing of other ports.
- [ ] **Tests.** A desktop test covers: no listener (the panel, with the start line), a listener that appears later (Retry frames the page), and a listener that answers with an error status (framed, because it answered).
- [ ] The desktop suite passes.

## Steps

- [ ] Decide where the check runs (main process, through an IPC call the renderer awaits) and write it.
- [ ] Write the panel in the renderer's style; write the tests.

## Notes

A page that stops answering while it is open shows its own errors inside the frame; the panel is only for the moment the view opens or Retry is pressed.
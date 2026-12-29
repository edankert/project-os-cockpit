---
type: "[[task]]"
id: TASK-0844
aliases: ["TASK-0844"]
title: "The capability register row and the change note for the local tool page"
status: backlog
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
parent: "[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"
effort: "XS"
due: ""
depends: ["[[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It]]", "[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else]]", "[[TASK-0842-The-Centre-Pane-Says-So-When-A-Local-Tool-Page-Does-Not-Answer]]", "[[TASK-0843-A-Link-Or-A-Navigator-Entry-Opens-The-Local-Tool-Page-In-The-Centre-Pane]]"]
blocks: []
related: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]"]
tests: []
---

# The capability register row and the change note for the local tool page

Deck, the sibling app in project-os-deck, learns about the new capability through the register. The register gets its row in the same commit as the change note (`CLAUDE.md`, the capability register rule; `docs/reference/cockpit-capability-register.md`, "The rule").

## Definition of Done

- [ ] **Register row.** `docs/reference/cockpit-capability-register.md` gets a new row, key `shell.reader.local-page`, under Shell capabilities: what the view does, the declaration, the frame's three flags, the origin lock, the not-answering panel and the link routing, with the files that hold them. A dated line in the register's change list names this task and the change note.
- [ ] **`shell.reader.viewer`** gets one dated line saying a second, separate frame exists for declared local pages and that the viewer's own rules did not change.
- [ ] **Change note.** `docs/changes/CHG-YYYYMMDD-The-Cockpit-Shows-A-Projects-Local-Tool-Page-In-Its-Centre-Pane.md` says what Edwin sees, what a project writes in its `SNAPSHOT.yaml`, and that the cockpit needs a rebuild and a restart.
- [ ] Both land in the same commit, and `bash tools/scripts/validate-docs.sh` passes.

## Steps

- [ ] Write the change note and the register lines after TASK-0840 to TASK-0843 are done.

## Notes

The template follow-up in project-os (documenting `project.local_pages` in `SNAPSHOT.md`) is named in the change note as not done here.
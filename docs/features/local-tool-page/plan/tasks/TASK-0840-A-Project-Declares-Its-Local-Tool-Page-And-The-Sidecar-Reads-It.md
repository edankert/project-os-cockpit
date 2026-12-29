---
type: "[[task]]"
id: TASK-0840
aliases: ["TASK-0840"]
title: "A project declares its local tool page in its SNAPSHOT.yaml, and the sidecar reads and checks it"
status: backlog
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
parent: "[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"
effort: "M"
due: ""
depends: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]"]
blocks: ["[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else]]"]
related: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]"]
tests: []
---

# A project declares its local tool page in its SNAPSHOT.yaml, and the sidecar reads and checks it

A project lists the local pages it serves under `project.local_pages` in its own `SNAPSHOT.yaml`, and the sidecar hands the checked list to the shell. A bad entry is refused with a reason a person can read. This follows [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page|ADR-0047]] option 1; if Edwin chooses option 2 or 3, this task reads that source instead and the rest of the DoD stands.

## Definition of Done

- [ ] **Reading.** The sidecar reads `project.local_pages` (a list of `name`, `url`, `start`) when it loads the snapshot and again when the file changes. A project without the key has no local pages and nothing else changes.
- [ ] **Checking.** An entry is refused when the scheme is not `http`, the host is not `127.0.0.1` or `localhost`, the port is missing, the name is empty, or two entries share a name. More than five entries: the first five are kept and the rest refused. Each refusal is logged with the entry and the reason.
- [ ] **A sidecar's port.** The shell refuses an entry whose port is the port of any sidecar it runs, because only the shell knows them all. The refusal appears where the other refusals do.
- [ ] **Served.** The list reaches the renderer through the payload the navigator already reads, with each entry's name, URL, start line and, for a refused entry, the reason.
- [ ] **The key survives the sync.** `python3 tools/scripts/sync-snapshot.py` run on a `SNAPSHOT.yaml` that carries `project.local_pages` leaves the key and its values unchanged. If it does not, that is fixed upstream in project-os first and synced here.
- [ ] **Tests.** A Python test covers each refusal above, a valid entry, a missing key, and the sync keeping the key; each rule is shown to fail when its check is removed. `.venv/bin/pytest -q` passes.

## Steps

- [ ] Find where the sidecar parses `SNAPSHOT.yaml` and where the navigator payload is built.
- [ ] Write the reader and the checks, and the shell's sidecar-port check.
- [ ] Write the tests; run the suite.

## Notes

The declaration is the only thing that lets the cockpit frame a local address. A link in a note to an address nobody declared keeps opening in the browser (TASK-0843).
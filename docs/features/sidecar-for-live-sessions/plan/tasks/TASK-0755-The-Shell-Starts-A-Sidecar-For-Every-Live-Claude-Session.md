---
type: "[[task]]"
id: TASK-0755
aliases: ["TASK-0755"]
title: "The shell starts a sidecar for every project with a live Claude session, without opening the project"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D9"]
parent: "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
effort: "M"
due: ""
depends: []
blocks: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
related: ["[[RISK-0016-A-Sidecar-For-Every-Live-Session-Multiplies-Processes]]", "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"]
tests: ["[[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
---

# The shell starts a sidecar for every project with a live Claude session

## Definition of Done
- [ ] At start-up, after the window is ready, the shell lists the tmux sessions on the cockpit's socket and starts the sidecar of each workspace whose session runs a `claude` process.
- [ ] When a Claude session starts in a project with no sidecar, that project's sidecar starts.
- [ ] A sidecar started this way does not open the project, does not take the window's focus, and is reused when the project is opened later.
- [ ] Projects with no live Claude session get no sidecar.
- [ ] Tests in `desktop/` for the selection (which workspaces get a sidecar) and for reuse on open; each fails with the change reverted.
- [ ] TST-0107 is moved from `draft` to `active` once the feature's criteria are proved.

## Steps
- [ ] Split `spawnSidecar` so the process start does not need a window; keep the `ready` event for a window that opens the project.
- [ ] Find live Claude sessions from tmux (`list-panes -a -F` with the pane's current command, or the sidecar's saved session facts from TASK-0729), and choose one source with a reason in Notes.
- [ ] Start the sidecars after the open project's own sidecar, so the first page is not slowed.
- [ ] Measure start-up with and without, three runs each, and record the numbers in RISK-0016.

## Notes
`spawnSidecar` is in `desktop/src/ipc/sidecar.ts`; tmux session naming is `tmuxSessionName` in `desktop/src/ipc/terminal.ts`.

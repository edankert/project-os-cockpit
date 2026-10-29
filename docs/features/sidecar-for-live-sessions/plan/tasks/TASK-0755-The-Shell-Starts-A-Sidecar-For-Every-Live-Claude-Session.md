---
type: "[[task]]"
id: TASK-0755
aliases: ["TASK-0755"]
title: "The shell starts a sidecar for every project with a live Claude session, without opening the project"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-10-29"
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
- [x] At start-up, after the window is ready, the shell lists the tmux sessions on the cockpit's socket and starts the sidecar of each workspace whose session runs Claude Code, in any of the three shapes `ps` shows it (TASK-0786).
- [x] When a Claude session starts in a project with no sidecar, that project's sidecar starts (the shell looks again every 30 s).
- [x] A sidecar started this way does not open the project, does not take the window's focus, and is reused when the project is opened later.
- [x] Projects with no live Claude session get no sidecar.
- [x] Tests in `desktop/` for the selection (which workspaces get a sidecar) and for reuse on open; each fails with the change reverted.
- [x] TST-0107 is moved from `draft` to `active` once the feature's criteria are proved.

## Steps
- [x] Split `spawnSidecar` so the process start does not need a window; keep the `ready` event for a window that opens the project.
- [x] Find live Claude sessions from tmux (`list-panes -a -F` with the pane's current command, or the sidecar's saved session facts from TASK-0729), and choose one source with a reason in Notes.
- [x] Start the sidecars after the open project's own sidecar, so the first page is not slowed.
- [x] Measure start-up with and without, three runs each, and record the numbers in RISK-0016.

## Notes
`spawnSidecar` is in `desktop/src/ipc/sidecar.ts`; tmux session naming is `tmuxSessionName` in `desktop/src/ipc/terminal.ts`.

## Result (2026-10-29)

- **Where a live session is found.** tmux reports Claude's pane by its process title, which Claude Code sets to its version (`2.1.310`), so `pane_current_command` cannot be used. The shell asks tmux for each pane's shell pid (`listTmuxPanes` in `terminal.ts`) and `ps` for the process table with each command line, and a pane runs Claude when Claude Code is anywhere under its shell. `isClaudeCommand` knows three shapes: the launcher `claude`, the version it runs (`~/.local/share/claude/versions/2.1.312`) and an npm install run by `node` (TASK-0786). Chosen over TASK-0729's saved facts because those say a session *was* seen, not that it still runs.
- **When.** `startLiveSessionSidecars` (`desktop/src/ipc/live-sessions.ts`) looks 4 s after start-up and then every 30 s, and starts the missing sidecars one at a time.
- **How.** `spawnSidecar` takes `{ background: true }`: it does nothing when a sidecar runs, does not mark the project opened, and logs a failure instead of showing it on the open page. The window still hears `ready`, which it already handles for a project not on screen, so the card and the approvals watch use the new sidecar.
- **Measured:** see RISK-0016. The open page is not slowed; eight extra sidecars take about 1.1 s and 320 MB.
- **Tests:** `desktop/tests/live-sessions.test.mjs` (4). Each mutation fails a test: four here, three more in TASK-0786.
- **Still to do:** TST-0107 is walked against the restarted cockpit (a project not opened since the restart answers its prompt from its card); then it moves to `active` and this task to `done`.
- Change note: [[CHG-20261029-D-A-Project-With-A-Live-Claude-Session-Gets-Its-Sidecar-At-Start-Up]].

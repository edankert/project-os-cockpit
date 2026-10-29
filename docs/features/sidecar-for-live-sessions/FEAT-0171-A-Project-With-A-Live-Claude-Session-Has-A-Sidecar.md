---
type: "[[feature]]"
id: FEAT-0171
aliases: ["FEAT-0171"]
title: "A project with a live Claude session has a sidecar even before it is opened, so its card can answer its permission prompts"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D9: 'start a sidecar for every project with a live Claude session, so its card can always answer. Edwin agreed, 2026-10-29.'"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "After the cockpit restarts, every project whose cockpit terminal still runs a Claude session gets its sidecar at once, without being opened. Its permission prompts then reach its project card instead of falling through to its terminal."
requirements: []
tasks:
  - "[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]"
  - "[[TASK-0784-A-Sidecar-Started-Beside-Another-Never-Takes-Its-Port-Or-Its-Health-Check]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
  - "[[RISK-0016-A-Sidecar-For-Every-Live-Session-Multiplies-Processes]]"
  - "[[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
---

# A project with a live Claude session has a sidecar

## Goal

A project with a live Claude session has a sidecar even before it is opened. Today a sidecar starts only when its project is opened in the window, so after a restart a project not yet opened has none. Its permission prompts go straight to its terminal, and its project card cannot show them (DES-0018, D9). This is the second prerequisite of [[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar|PHASE-047]].

## Scope

In scope:

- At start-up, the shell finds the cockpit's tmux sessions that still run Claude and starts each one's sidecar without opening the project.
- While the cockpit runs, a Claude session started in a project with no sidecar gets one.
- A sidecar started this way behaves like one started by opening: opening the project later reuses it (`spawnSidecar` is already idempotent).

Out of scope:

- Codex sessions. They cannot be answered from the cockpit (FEAT-0159), so they gain nothing from a sidecar here.
- Stopping a sidecar when its session ends. Today no sidecar stops until the app quits; that stays, and RISK-0016 watches the cost.

## Acceptance

- With two projects running Claude in cockpit terminals and only one opened, the cockpit is restarted; within 15 seconds both projects have a live sidecar, and the unopened project is still not opened.
- A permission prompt raised in the unopened project's session appears in its project card and is answered from there, and the session continues.
- Opening that project afterwards starts no second sidecar.
- A project with no live Claude session gets no sidecar at start-up.
- Start-up of the window is not delayed by the extra sidecars: the open project's page is ready as fast as before, within the noise of three runs.

## Verification

Not built yet.

## Findings

- `spawnSidecar(workspace, window)` (`desktop/src/ipc/sidecar.ts`, about line 176) takes a window and re-binds it when a sidecar already runs. A sidecar started without opening needs either no window or the main window without sending it `ready`.
- Terminals are tmux clients on the `-L cockpit` socket, one named session per workspace (`desktop/src/ipc/terminal.ts`, `tmuxSessionName`). The tmux server outlives the app, which is why a session is still live after a restart.
- TASK-0729 already keeps each project's last facts for cards with no sidecar; that path stays for projects with no live session.
- The prompt reaches the card through FEAT-0159's approval route, which needs a sidecar to post to. That is the whole reason for this feature.

## Risk scan

One trigger applies: a runtime increase. Up to a dozen extra Python processes at start-up. Recorded as [[RISK-0016-A-Sidecar-For-Every-Live-Session-Multiplies-Processes|RISK-0016]].

## Links

- Plan: `plan/PLAN.md` beside this note
- Task: [[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]
- Acceptance check: [[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]

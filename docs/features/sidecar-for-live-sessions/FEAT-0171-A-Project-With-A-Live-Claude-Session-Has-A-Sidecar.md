---
type: "[[feature]]"
id: FEAT-0171
aliases: ["FEAT-0171"]
title: "A project with a live Claude session has a sidecar even before it is opened, so its card can answer its permission prompts"
status: done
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
  - "[[TASK-0786-The-Reviews-Findings-Are-Fixed]]"
  - "[[TASK-0802-A-Sidecar-Started-In-The-Background-Leaves-The-Open-Projects-Focus-Alone]]"
  - "[[TASK-0853-Sidecars-That-Lose-The-Same-Port-Do-Not-All-Try-The-Same-Next-One]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_round: "2"
review_response: "Both findings are fixed in TASK-0786: Claude is found by its version path and as node running cli.js, and the reuse test asserts one live sidecar on the same port, passing five runs of three files together."
review_response_date: 2026-10-29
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

## Review

Round 1, 2026-10-29: two reviewers with clean context read commits 9e3af22 and f715919. Verdict: changes requested. Both findings are fixed in [[TASK-0786-The-Reviews-Findings-Are-Fixed|TASK-0786]].

| # | Finding | Verdict | What was done |
| --- | --- | --- | --- |
| 9 | A live Claude is found only when `ps` names it exactly `claude`. Claude Code shown by its version path (`~/.local/share/claude/versions/2.1.312`), or run as `node …/cli.js`, is missed. | Holds | The shell reads each process's whole command line (`ps -o command=`) and `isClaudeCommand` accepts all three shapes; Codex, the Claude desktop app and an unrelated `node` are not taken. Tested; removing either new shape fails the test. |
| 10 | "… opening it reuses it" asserts one spawn, and failed in 2 of 4 runs beside two other files that start sidecars, because TASK-0784's retry may spawn twice. | Holds | The test now asserts one live child, the same address before and after opening, and no spawn after the first start. The three files passed together 5 runs of 5. Making opening start a new sidecar fails it. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

Both findings are fixed. The shell finds Claude by the launcher, the `claude/versions/<v>` path or `node …/@anthropic-ai/claude-code/cli.js`, and rejects Codex, the desktop app, a bare `node` and an unrelated path. The reuse test asserts one live child, the same address and no later spawn; the desktop suite passed 493 of 493.

The detection was not broken on purpose, and the five-run stress check was not repeated.

## Links

- Plan: `plan/PLAN.md` beside this note
- Tasks: [[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]], [[TASK-0784-A-Sidecar-Started-Beside-Another-Never-Takes-Its-Port-Or-Its-Health-Check]], [[TASK-0786-The-Reviews-Findings-Are-Fixed]]
- Acceptance check: [[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]

## Decision record

> [!note] Accepted at review — 2026-10-29 (user:edwin)
> Answered in the bar, asked by agent:claude: Accept FEAT-0171 at review: A project with a live Claude session has a sidecar even before it is opened, so its card can answer its permission prompts

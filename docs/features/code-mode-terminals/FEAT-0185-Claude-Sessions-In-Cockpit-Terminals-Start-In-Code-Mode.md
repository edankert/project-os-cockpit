---
type: "[[feature]]"
id: FEAT-0185
aliases: ["FEAT-0185"]
title: "A Claude session started in a cockpit terminal runs in Code Mode, unless you turned Code Mode off in your own shell settings"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Edwin 2026-11-20, after the Code Mode start test: 'do the next steps' (the measured comparison, then turning Code Mode on for cockpit terminals)"
goal: "A Claude session started in a cockpit terminal runs in Claude Code's Code Mode, where one script makes several tool calls, so a session spends about a quarter less on the same work. Setting CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=0 in your own ~/.zshrc keeps it off."
requirements: []
tasks:
  - "[[TASK-0824-The-Terminal-Shell-Turns-On-Code-Mode-Unless-You-Turned-It-Off]]"
release: ""
acceptance_exception: "The only visible effect is Claude Code's own start-up line, 'Code Mode (experimental) is on'. An automated test starts zsh from the generated files and reads the variable back, and the measurement below ran real sessions; a walk would repeat the test by eye."
acceptance: ""
design: ""
reviewed_by: ["model:claude-opus-5-5 (independent-reviewer, round 1, A)", "model:claude-opus-5-5 (independent-reviewer, round 1, B)", "model:claude-opus-5-5 (independent-reviewer, round 2, A)", "model:claude-opus-5-5 (independent-reviewer, round 2, B)"]
review_date: 2026-11-20
review_verdict: approved
review_round: 2
review_response: "Round 1: both findings applied in TASK-0824: an empty value from ~/.zshrc is kept (the shell tests ${VAR+set}), and a 1 the cockpit supplied no longer reaches the terminals of a cockpit started from a cockpit terminal (COCKPIT_CODE_MODE_DEFAULT marker, dropped with the variable in inheritedValue). Round 2: both reviewers approved; the edge case reviewer A noted (a 0 typed by hand in a cockpit terminal was dropped) is fixed by dropping only a 1. Desktop 539 passed."
review_response_date: 2026-11-20
related: ["[[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]", "[[RISK-0017-A-Code-Mode-Session-Resumes-Only-With-Code-Mode-On]]"]
---

# Claude sessions in cockpit terminals start in Code Mode

## Goal

A Claude session started in a cockpit terminal runs in Claude Code's Code Mode. In Code Mode, Claude writes one short JavaScript program that makes several tool calls, instead of asking the model again after every call. On the measured tasks below the same work cost about a quarter less. Code Mode is experimental in Claude Code, so it stays easy to turn off: `export CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=0` in `~/.zshrc` wins.

## Why: what was measured on 2026-11-20

Two tasks, each run once with Code Mode and once without, in throwaway git worktrees of this repository. Same model (Opus 5.5), auto mode, project-os plugin loaded, Claude Code 2.1.329.

| Task | Mode | Model requests | Tokens read | Cost, in input-token units |
|---|---|---|---|---|
| Close-out readiness report for FEAT-0184 (read 8 notes, run the validator) | Code Mode | 4 | 166k | 61.8k |
| | without | 6 | 354k | 83.1k |
| Set `updated:` in 7 task notes, run the snapshot sync and the validator | Code Mode | 5 | 203k | 61.5k |
| | without | 6 | 360k | 82.3k |

The cost column weights fresh input at 1, cache writes at 1.25, cache reads at 0.1 and output at 5, which is how the API prices them. Both tasks came out about 25% cheaper. Both pairs gave the same answers, and both edit runs changed the same 7 lines and nothing else.

Two causes. Code Mode needed fewer model requests. Also, every Code Mode request started from a smaller fixed prompt: 36.5k tokens against 55.7k, because the tools are described once as a script interface.

What else the tests showed:

- **Both plugins work.** Code Mode started with the project-os plugin and with the cockpit plugin, and the sidecar saw the session's prompt, its busy and waiting states, and each tool call made inside a script.
- **The project's hooks see every call inside a script.** A PreToolUse hook logged the script and then each of its three calls. The document-first gate therefore still checks every Write and Edit, and the reviewers' call budget still counts every call.
- **A Code Mode session asked three times for permission to overwrite a note, in auto mode.** The run without Code Mode edited the same notes with a shell command and asked nothing. In a cockpit terminal such a prompt reaches the bar ([[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit|FEAT-0159]]); in an unattended run it waits.
- **One run per arm, on two small tasks.** The earlier estimate from 88 transcripts put the saving at 22–44% of requests; this measurement agrees with its low end.

## Scope

In scope: the shell startup file a cockpit terminal runs (`.zshrc` under the instrument folder, written by `desktop/src/ipc/agent-instrument.ts`) sets `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1` when the variable is not set at all, and sets `COCKPIT_CODE_MODE_DEFAULT=1` beside it. A cockpit started from such a terminal drops both from the environment it gives its own terminals (`inheritedValue` in `desktop/src/ipc/terminal.ts`), as it already drops its plugin folder.

Out of scope:

- Plain terminals outside the cockpit. Nothing outside the cockpit's own shell changes.
- Codex. The variable is Claude Code's.
- A setting in the cockpit's own window. Your `~/.zshrc` is where a shell variable is already chosen.

## Acceptance

1. In a new cockpit terminal with no value of your own, `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` is `1`, also in a shell started inside it.
2. A value set in `~/.zshrc`, including `0` and an empty value, is kept unchanged.
3. With `COCKPIT_NO_INSTRUMENT=1` inside the shell, the variable is not set by the cockpit, also when the cockpit itself was started from a cockpit terminal.
4. Nothing under `~/.claude` is written (RISK-0004).

## Verification

- `node --test tests/*.test.mjs` in `desktop/`, 2026-11-20, after the review fixes: 539 passed, 0 failed.
- Criteria 1, 2 and 4 are the two Code Mode tests and the `~/.claude` fingerprint in `desktop/tests/claude-plugin-shell.test.mjs`, which start a real zsh from the generated files. Criterion 3 is the kill-switch case there and the Code Mode test in `desktop/tests/terminal-inherited-env.test.mjs`, for the spawn environment and the tmux server's.
- Deliberate breaks of the built files, each caught by a test: no default value, a forced `1`, the line outside the `COCKPIT_NO_INSTRUMENT` block, an empty value treated as unset, the cockpit's `1` not dropped, the tmux server's marker not read, and the marker passed on.
- The measurement under "Why" ran real Claude sessions in Code Mode with both plugins loaded.

## Review

Round 1: two independent reviewers, from the packet. B approved; A requested changes. Both findings are applied (TASK-0824, "Review fixes, round 1").

- **An empty value was replaced by `1`** (A and B). `export CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=` in `~/.zshrc` came out as `1`, because `${VAR:-1}` treats empty as unset. The shell now tests whether the variable is set at all.
- **The kill switch leaked a cockpit's `1`** (A). A cockpit started from a cockpit terminal, as `npm start` in `desktop/` often is, inherited the `1` and passed it to every terminal it opened, including one with `COCKPIT_NO_INSTRUMENT=1`. The shell now marks its `1` with `COCKPIT_CODE_MODE_DEFAULT=1`, and the terminal drops both.

Round 2: two fresh reviewers, from the round-two packet. Both found both fixes hold and approved. Reviewer A noted an edge case outside the round: a `0` typed by hand in a cockpit terminal, which still carries the marker, was dropped by a cockpit started from it. Fixed the same day: the terminal drops the variable only while it holds the cockpit's `1`.

Noted and left: the first commit message said the change takes effect "in terminals opened after a cockpit restart"; a tmux shell that survives the restart keeps its old environment, as the change note says.

## Links

- Task: [[TASK-0824-The-Terminal-Shell-Turns-On-Code-Mode-Unless-You-Turned-It-Off|TASK-0824]]
- Risk: [[RISK-0017-A-Code-Mode-Session-Resumes-Only-With-Code-Mode-On|RISK-0017]]
- Code: `desktop/src/ipc/agent-instrument.ts` (`zshrc`), tests in `desktop/tests/claude-plugin-shell.test.mjs`

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-11-20 (user:edwin)
> Should Claude's Code Mode (measured about 25% cheaper on two small tasks) be on in every terminal, not only the cockpit's? Turning it on everywhere means adding `export CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1` to your ~/.zshrc. Then any session resumes from any terminal, and project-os-bench runs would also use Code Mode unless that repo pins the setting.
> → Accept — option 1: Everywhere (Recommended): Add the export line to ~/.zshrc. Every new Claude session starts in Code Mode, and the resume restriction goes away. The cockpit change stays and keeps your value.

Card aabdcb150909 wrote this line into TASK-0822, the snapshot's focus item; it was moved here, the note it is about. The line was added to Edwin's `~/.zshrc` the same day. This feature's cockpit change stays: on a Mac without that line it still turns Code Mode on in cockpit terminals.


---
type: "[[change]]"
id: CHG-20261120-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode
title: "A Claude session started in a cockpit terminal runs in Code Mode, unless your own ~/.zshrc turned it off"
status: merged
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"]
commit: ""
pr: ""
impacts: ["desktop/src/ipc/agent-instrument.ts", "desktop/src/ipc/terminal.ts", "desktop/tests/claude-plugin-shell.test.mjs", "desktop/tests/terminal-inherited-env.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[RISK-0017-A-Code-Mode-Session-Resumes-Only-With-Code-Mode-On]]", "[[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]"]
---

# Claude sessions in cockpit terminals start in Code Mode

## Summary

A Claude session you start in a cockpit terminal now opens with "Code Mode (experimental) is on". In Code Mode, Claude writes one short script that makes several tool calls, instead of going back to the model after each one. On two measured tasks this cost about 25% less (FEAT-0185, "Why").

To keep it off, put `export CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=0` in `~/.zshrc`. The cockpit keeps any value set there, an empty one included.

## What changed

- The `.zshrc` the cockpit writes for its terminals exports `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` as `1` when your `~/.zshrc` set no value, and `COCKPIT_CODE_MODE_DEFAULT=1` beside it. It runs after your `~/.zshrc` and inside the block that `COCKPIT_NO_INSTRUMENT=1` switches off.
- A cockpit started from a cockpit terminal drops both variables when the marker is there, from the terminals it opens and from its tmux server, so its `1` does not reach a terminal where `COCKPIT_NO_INSTRUMENT=1` is set. A value you set yourself carries no marker and is kept, and so is a `0` you type by hand in a cockpit terminal: only the cockpit's `1` is dropped.
- Nothing else changed: the plugin, the sidecar, plain terminals and Codex are as before.

## What you may notice

- A session started in a cockpit terminal can be resumed only with Code Mode on. From a plain terminal, use `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1 claude --resume` ([[RISK-0017-A-Code-Mode-Session-Resumes-Only-With-Code-Mode-On|RISK-0017]]).
- In auto mode a Code Mode session may ask for permission to overwrite a file where it did not before. In a cockpit terminal that prompt reaches the bar.

## Impact

- **Desktop shell**: `zshrc()` in `ipc/agent-instrument.ts`; `inheritedValue`, `cleanEnv` and `cleanTmuxServerEnv` in `ipc/terminal.ts`.
- **Capability register**: `shell.terminal` gains a dated line.
- Takes effect in terminals the cockpit opens after a restart. A shell already open in tmux keeps its environment, and a running Claude session keeps its mode.

## Verification

- `desktop/tests/claude-plugin-shell.test.mjs`, run in a real zsh: the variable is `1` with no value of the user's, also in a nested shell, and exported; `0` or `1` from `~/.zshrc` is kept; `COCKPIT_NO_INSTRUMENT=1` leaves it unset; `~/.claude` is untouched. Each of three deliberate breaks in the built file (no default, a forced `1`, the line outside the kill-switch block) made one of these tests fail.
- After the independent review: an empty value from `~/.zshrc` is kept, and `terminal-inherited-env.test.mjs` checks that a cockpit's `1` with its marker is dropped from the spawn environment and the tmux server's, while the person's `1`, `0` or empty value is kept. Eight deliberate breaks were each caught.
- Desktop suite, 2026-11-20: 539 passed.

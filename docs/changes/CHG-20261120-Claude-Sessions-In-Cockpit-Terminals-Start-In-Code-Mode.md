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
impacts: ["desktop/src/ipc/agent-instrument.ts", "desktop/tests/claude-plugin-shell.test.mjs"]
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

To keep it off, put `export CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=0` in `~/.zshrc`. The cockpit keeps any value set there.

## What changed

- The `.zshrc` the cockpit writes for its terminals exports `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` as `1` when your `~/.zshrc` set no value. It runs after your `~/.zshrc` and inside the block that `COCKPIT_NO_INSTRUMENT=1` switches off.
- Nothing else changed: the plugin, the sidecar, plain terminals and Codex are as before.

## What you may notice

- A session started in a cockpit terminal can be resumed only with Code Mode on. From a plain terminal, use `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1 claude --resume` ([[RISK-0017-A-Code-Mode-Session-Resumes-Only-With-Code-Mode-On|RISK-0017]]).
- In auto mode a Code Mode session may ask for permission to overwrite a file where it did not before. In a cockpit terminal that prompt reaches the bar.

## Impact

- **Desktop shell**: `zshrc()` in `ipc/agent-instrument.ts`.
- **Capability register**: `shell.terminal` gains a dated line.
- Takes effect in terminals the cockpit opens after a restart. A shell already open in tmux keeps its environment, and a running Claude session keeps its mode.

## Verification

- `desktop/tests/claude-plugin-shell.test.mjs`, run in a real zsh: the variable is `1` with no value of the user's, also in a nested shell, and exported; `0` or `1` from `~/.zshrc` is kept; `COCKPIT_NO_INSTRUMENT=1` leaves it unset; `~/.claude` is untouched. Each of three deliberate breaks in the built file (no default, a forced `1`, the line outside the kill-switch block) made one of these tests fail.
- Desktop suite, 2026-11-20: 538 passed.

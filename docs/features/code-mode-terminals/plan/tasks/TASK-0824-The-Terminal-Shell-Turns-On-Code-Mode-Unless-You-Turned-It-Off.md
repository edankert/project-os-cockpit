---
type: "[[task]]"
id: TASK-0824
aliases: ["TASK-0824"]
title: "A cockpit terminal's shell turns on Code Mode for Claude, unless your own shell settings already chose a value"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["Edwin 2026-11-20: 'do the next steps'"]
parent: "[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[RISK-0017-A-Code-Mode-Session-Resumes-Only-With-Code-Mode-On]]"]
tests: []
---

# The terminal's shell turns on Code Mode unless you turned it off

## Definition of Done
- [x] A new cockpit terminal has `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1` when `~/.zshrc` sets no value, and a nested shell keeps it.
- [x] A value from `~/.zshrc`, `0` or empty included, is kept.
- [x] `COCKPIT_NO_INSTRUMENT=1` inside the shell leaves the variable unset.
- [x] The tests in `desktop/tests/claude-plugin-shell.test.mjs` prove all three, and the desktop suite passes.

## Review fixes, round 1
- [x] An empty value from `~/.zshrc` is kept, not replaced by `1` (both reviewers): the shell tests whether the variable is set at all (`${VAR+set}`), not whether it is non-empty.
- [x] A `1` the cockpit's shell supplied does not reach a terminal of a cockpit started from a cockpit terminal (reviewer A). The shell exports `COCKPIT_CODE_MODE_DEFAULT=1` beside it; `inheritedValue` in `terminal.ts` drops the marker always, and drops the variable when the marker is present, from the spawn environment and from the tmux server's global environment.
- [x] Tests for both, in `claude-plugin-shell.test.mjs` and `terminal-inherited-env.test.mjs`.

## Steps
- [x] In `zshrc()` in `desktop/src/ipc/agent-instrument.ts`, export the variable with `${CLAUDE_CODE_EXPERIMENTAL_CODE_MODE:-1}` inside the `COCKPIT_NO_INSTRUMENT` block, after the user's `~/.zshrc` is sourced.
- [x] Extend the shell tests.
- [x] Change note, register row, RISK-0017.

## Acceptance checks reopened
None. TST-0094 checks that a session reports through the plugin, and that is unchanged; the measurement in FEAT-0185 ran sessions with both plugins in Code Mode.

## Notes
The value is set in the shell, not in the spawn environment that `ensureInstrumentation` returns, so that `~/.zshrc`, which is sourced first, can override it. A cockpit started from a cockpit terminal inherits the variable. When `COCKPIT_CODE_MODE_DEFAULT=1` says the cockpit's shell supplied it, `inheritedValue` drops both, as it drops the cockpit's plugin folder, so `COCKPIT_NO_INSTRUMENT=1` leaves the variable unset there too. A value the person set themselves carries no marker and is kept.

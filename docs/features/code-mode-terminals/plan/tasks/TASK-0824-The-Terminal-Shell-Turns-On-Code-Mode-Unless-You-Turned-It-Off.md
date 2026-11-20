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
- [x] A value from `~/.zshrc`, `0` included, is kept.
- [x] `COCKPIT_NO_INSTRUMENT=1` inside the shell leaves the variable unset.
- [x] The tests in `desktop/tests/claude-plugin-shell.test.mjs` prove all three, and the desktop suite passes.

## Steps
- [x] In `zshrc()` in `desktop/src/ipc/agent-instrument.ts`, export the variable with `${CLAUDE_CODE_EXPERIMENTAL_CODE_MODE:-1}` inside the `COCKPIT_NO_INSTRUMENT` block, after the user's `~/.zshrc` is sourced.
- [x] Extend the shell tests.
- [x] Change note, register row, RISK-0017.

## Acceptance checks reopened
None. TST-0094 checks that a session reports through the plugin, and that is unchanged; the measurement in FEAT-0185 ran sessions with both plugins in Code Mode.

## Notes
The value is set in the shell, not in the spawn environment that `ensureInstrumentation` returns, so that `~/.zshrc`, which is sourced first, can override it. `cleanEnv` in `terminal.ts` does not strip the variable, so a cockpit started from a cockpit terminal passes it on unchanged, which gives the same result.

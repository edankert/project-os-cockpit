---
type: "[[test]]"
id: TST-0120
aliases: ["TST-0120"]
title: "The project-os plugin shows no wrong-model warning when ANTHROPIC_MODEL chose the model the session runs"
status: active
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: unit
entrypoint: "claude plugin test tools/adapters/claude-code/plugin"
path: "tools/adapters/claude-code/plugin/tests/project-os.test.ts"
command: "claude plugin test tools/adapters/claude-code/plugin"
covers: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
issues: []
tasks: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The plugin's wrong-model warning stays quiet for a model chosen for the terminal

## Purpose

This test proves the new rule of HC-011: when `ANTHROPIC_MODEL` is set and the session runs that model, the project-os plugin shows no wrong-model warning, because the person chose the model for this terminal. It runs the plugin's own test file, as synced from project-os.

## Procedure

- A repository pinned to `fable`, a session on Opus 5.5 and `ANTHROPIC_MODEL=opus`: no warning row and no warning in the model's context.
- The same with `ANTHROPIC_MODEL` unset: the warning names Opus and the pin, as today.
- `ANTHROPIC_MODEL=opus` but the session runs another model (for example after `/model`): the warning still shows, because the session no longer runs the chosen model.

## Expected results

- `claude plugin test tools/adapters/claude-code/plugin` reports every case passed and exits 0.

## Adequacy (who verifies this test?)

- Removing the new check from `modelWarning` in `tools/adapters/claude-code/plugin/hooks/register.ts` (`if (chosen && honoursPin(model, chosen)) return undefined`) failed "a session on the model ANTHROPIC_MODEL chose draws no warning and adds none to the context". The implementer of TASK-0836 saw this in project-os on 2026-11-21, and the main session saw it again on this repository's copy after the sync. With the check restored the case passes.
- Two more cases hold the rule in on both sides: "the same session with ANTHROPIC_MODEL unset is warned, naming the model and the pin" and "a session that left the model ANTHROPIC_MODEL chose is warned again".
- The command runs the plugin's whole suite. One other test in it, about the project line, failed before this work and was fixed under [[TASK-0838-The-Project-Line-Test-For-Another-Plugins-Segment-Passes-Again|TASK-0838]], so the command exits 0 only from that fix on.
- The command must be typed as `command claude plugin test …` on a machine where `claude` is an alias that adds an option; the alias makes the test command refuse to run.

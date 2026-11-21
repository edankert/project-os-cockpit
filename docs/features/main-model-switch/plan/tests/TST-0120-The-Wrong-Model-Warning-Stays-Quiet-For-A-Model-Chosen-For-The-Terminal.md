---
type: "[[test]]"
id: TST-0120
aliases: ["TST-0120"]
title: "The project-os plugin shows no wrong-model warning when ANTHROPIC_MODEL chose the model the session runs"
status: draft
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

- To be filled by the implementer: remove the new `ANTHROPIC_MODEL` check from `register.ts` and record which case failed.

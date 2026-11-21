---
type: "[[test]]"
id: TST-0119
aliases: ["TST-0119"]
title: "The pin hook gives each sub-agent the model the routing table names for the main session's model"
status: draft
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: integration
entrypoint: "bash tools/scripts/test-handover.sh"
path: "tools/scripts/test-handover.sh"
command: "bash tools/scripts/test-handover.sh"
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
related: ["[[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States]]"]
---

# The pin hook gives each sub-agent the model the routing table names

## Purpose

This test proves that a hand-over runs on the model the routing table gives for the main session's model, and that the pin hook (HC-014) finds that main model from each of its sources. It runs this repository's own copy of the hook after the sync from project-os. It shares its script with [[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States|TST-0118]]; the cases below are the ones this test adds.

## Procedure

The script feeds the hook the JSON that Claude Code sends it, with a fake transcript and fake settings files, and reads what the hook prints.

- **Opus main session:** a hand-over to `implementer` with no `model` is answered `allow` with `updatedInput` holding the whole `tool_input` plus the Sonnet model; a hand-over to `closer` is not rewritten.
- **Fable main session:** no hand-over is rewritten.
- **A passed model:** the table's model is allowed; any other model is denied, and the message names the model that applies.
- **Each source of the main model:** the transcript's last main-thread request; `ANTHROPIC_MODEL` when the transcript has none; `"model"` in `.claude/settings.local.json`, then `.claude/settings.json`, then `~/.claude/settings.json` (a fake home); unknown when none gives one, which changes nothing.
- **Only the tail of the transcript is read:** a large transcript whose last main-thread request names Opus is read correctly.
- **A call inside a Code Mode script** (`tool_use_id` starting `repl_`) is rewritten like any other.
- **A sub-agent's call** (`agent_id` present) is not rewritten.
- **An unreadable transcript** lets the call through.
- **The generator:** a generated repository has the routing file, and `--check` reports it drifted after a hand edit.

## Expected results

- The last line reads `test-handover: N assertions, 0 failure(s)` and the script exits 0.

## Adequacy (who verifies this test?)

- To be filled by the implementer: for each new rule (the rewrite, the allow of the table's model, each source of the main model, the sub-agent check, the fail-open), remove its guard from the hook and record which assertion failed.

---
type: "[[risk]]"
id: RISK-0019
aliases: ["RISK-0019"]
title: "The transcript record the pin hook reads the main session's model from is not a documented format"
status: open
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]"]
related: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]", "[[RISK-0004-Hook-Injection-Surface]]"]
---

# The pin hook reads the main session's model from a transcript record that Claude Code does not document

## Description

The pin hook (HC-014) is not told which model the main session runs, so [[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session|TASK-0836]] reads it from the session's transcript: the last `api-request` record with `querySource: "repl_main_thread"` and its `params.model`. That record was found by experiment in Claude Code 2.1.330; no Claude Code document promises it.

If a release drops the record, the hook falls back to `ANTHROPIC_MODEL` and then to the settings files, which is usually the same answer. The worse case is a record that stays but changes meaning, for example a field that names a sub-agent's or a side request's model. The hook would then route the implementer by the wrong row, and the person would see the implementer on an unexpected model on the worker card's split line.

## Mitigation

- The fallbacks: `ANTHROPIC_MODEL`, then `"model"` in the settings files, then unknown, which changes nothing.
- Only a record marked as the main thread counts, and only the latest one in the tail of the file.
- The hook fails open: a transcript it cannot read lets the call through unchanged.
- `test-handover.sh` (TST-0119) feeds the hook a fake transcript in today's shape, so a change in the hook's reading is caught; a change in Claude Code's format is not.

## Triggers

- After a Claude Code update, the worker card's split line shows the implementer on a model the routing table does not give for the main session's model.
- The hook rewrites a hand-over in a session where `ANTHROPIC_MODEL` and the pin both say Fable.

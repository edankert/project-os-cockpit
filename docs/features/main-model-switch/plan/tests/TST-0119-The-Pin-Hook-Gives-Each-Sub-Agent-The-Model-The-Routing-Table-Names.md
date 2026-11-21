---
type: "[[test]]"
id: TST-0119
aliases: ["TST-0119"]
title: "The pin hook gives each sub-agent the model the routing table names for the main session's model"
status: active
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

Each guard below was removed from `tools/adapters/claude-code/hooks/agent-model-pin.py`, the script was run, the named assertion failed, and the guard was restored (2026-11-21, the implementer of TASK-0836, in project-os). The main session repeated the three marked "repeated here" on this repository's copy after the sync, with the same result.

- **The rewrite** (repeated here). Without `if routed and not same_model(routed, pin) …`, "route, Opus main: implementer with no model is allowed with updatedInput = the call + model sonnet" failed, with 13 more.
- **The table's model is allowed** (repeated here). With `applies = routed or pin` cut to `pin`, "route, Opus main: implementer passing sonnet (the table's model) is allowed" failed, with 3 more.
- **A sub-agent's call** (repeated here). Without `if data.get("agent_id")`, "route: a subagent's call (agent_id) is not rewritten" failed, with 1 more.
- **The transcript as a source.** With `transcript_model` returning nothing, "the transcript wins over ANTHROPIC_MODEL" failed, with 12 more.
- **Only main-thread requests count.** Without the `querySource in MAIN_THREAD` check, "a subagent's request record is skipped" failed.
- **A message no model wrote is skipped.** Without the check for a model name starting with `<`, "with no request record, the last main-thread message counts" failed.
- **`ANTHROPIC_MODEL`.** With the environment not read, "ANTHROPIC_MODEL when there is no transcript" failed, with 4 more.
- **The three settings files.** Dropping `.claude/settings.local.json` failed "settings.local.json wins over .claude/settings.json". Dropping `.claude/settings.json` failed "source: .claude/settings.json". Not adding `~/.claude/settings.json` failed "~/.claude/settings.json last".
- **Only the end of the transcript is read.** With every read cut to 64 KiB, "a 2 MB transcript whose last main-thread request is 100 KB from its end gives Opus" failed. With the limit raised from 8 MiB to 1 GiB, "a request 10 MB from the end is beyond what is read" failed.
- **Unreadable files let the call through.** Without the `except OSError` around the transcript read, "an unreadable transcript falls through to ANTHROPIC_MODEL" failed. Without the `except` around a settings file, seven assertions failed, the first "pin: implementer with model fable is denied". Without both the inner `except` and the outer catch-all for the routing table, "an unreadable routing table lets the call through unchanged" failed.

One guard has no assertion of its own: the outer catch-all at the bottom of the file. No input reaches it while the inner guards are in place.

A live run is not part of this script. On 2026-11-21 the main session ran the hook and the generated table in a scratch folder with a stand-in `implementer` pinned to Opus 5.5: with Opus as the main session the stand-in ran on Sonnet 5.5, and with Fable it ran on Opus 5.5.

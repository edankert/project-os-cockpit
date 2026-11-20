---
type: "[[test]]"
id: TST-0118
aliases: ["TST-0118"]
title: "The hand-over hooks, the per-prompt line and the generated sub-agents behave as HOOKS.md states"
status: active
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: integration
entrypoint: "bash tools/scripts/test-handover.sh"
path: "tools/scripts/test-handover.sh"
command: "bash tools/scripts/test-handover.sh"
covers: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
issues: []
tasks: ["[[TASK-0828-Project-Os-Generates-The-Implementer-Closer-And-Scout-Sub-Agents]]", "[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]", "[[TASK-0830-This-Repository-Runs-Fable-In-Front]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The hand-over hooks, the per-prompt line and the generated sub-agents behave as HOOKS.md states

## Purpose

This test proves the three template pieces that make a session hand long runs over, as this repository received them from project-os. It runs this repository's own copies of the hooks and of `generate-adapters.py`, so it also shows the sync delivered working files.

## Procedure

The script feeds each hook the JSON that Claude Code sends it and reads what the hook prints. It makes 54 assertions in four groups.

- **The per-prompt line** (`model-routing-hint.sh`, HC-008): for a task in progress it names `implementer`, `closer` and `scout`, on one line.
- **The reminder** (`handover-reminder.sh`, HC-013): nothing below 15 calls; the reminder at 15 and at 45; nothing between; a new prompt starts the count again; a sub-agent's call and the hand-over call are not counted; `PROJECT_OS_HANDOVER_AFTER` changes the number and `0` or a non-number switches it off.
- **The refusal** (`agent-model-pin.sh`, HC-014): a hand-over that passes a different `model` for a pinned agent is denied with the agent's pin in the message; the same model, no model, an agent with no file and unreadable input all pass.
- **The generator**: a generated repository has the five agents, `implementer` pinned to `claude-opus-5-5`, `closer` and `scout` to `claude-sonnet-5-5`; `--install-hooks` adds the template's missing hooks to an existing `hooks` key and keeps the repository's own.

## Expected results

- The last line reads `test-handover: 54 assertions, 0 failure(s)` and the script exits 0.

## Adequacy (who verifies this test?)

- Written upstream with the hooks (project-os `0c9f822`). The implementer broke each hook in turn and saw an assertion fail; the main session re-ran the script in project-os and here, 50 assertions and 0 failures both times on 2026-11-20. Four more were added the same day with TASK-0834 (project-os `8dc0bba`): calls made inside a Code Mode script and `Poll` calls are not counted, and each script is counted once. Removing either guard from the hook failed two of them.
- What it cannot show: that a real session acts on the reminder. That is [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]], which Edwin walks, and the benchmark re-run of [[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up|TASK-0833]].

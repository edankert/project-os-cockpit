---
type: "[[task]]"
id: TASK-0828
aliases: ["TASK-0828"]
title: "project-os generates the implementer, closer and scout sub-agents, and the per-prompt hint names them"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
parent: "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
effort: ""
due: ""
depends: []
blocks: ["[[TASK-0830-This-Repository-Runs-Fable-In-Front]]", "[[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin]]"]
related: []
tests: ["[[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States]]"]
---

# project-os generates the implementer, closer and scout sub-agents, and the per-prompt hint names them

## Definition of Done
- [x] In `~/Dev/repos/project-os`, `tools/scripts/generate-adapters.py` emits `implementer` (pinned to `claude-opus-5-5`), `closer` and `scout` (both pinned to `claude-sonnet-5-5`) beside `planner` and `independent-reviewer`, for Claude Code; for Codex it emits the three profiles without pins.
- [x] The upstream `closer` is generic. It names no file that only this repository has, such as `docs/reference/cockpit-capability-register.md`; a repository with such an obligation states it in its own `CLAUDE.md`.
- [x] `tools/adapters/claude-code/hooks/model-routing-hint.sh` names `implementer` when the focus task is at `doing`, and names `closer` and `scout` where they apply.
- [x] The rule for who does what (the main session talks, scopes and judges; any run of more than about ten tool calls goes to a sub-agent) is written once, in one template-owned file, and the agent files and the hint point to it rather than restating it.
- [x] HOOKS.md HC-008 and ADAPTER.md "Delegation and model pins" describe the five agents and the new hint.
- [x] `bash tools/scripts/test-hooks.sh` in project-os passes, and a test covers the hint naming `implementer` (it is in `test-handover.sh`; see Outcome).
- [x] `python3 tools/scripts/generate-adapters.py --check` in project-os reports nothing drifted.

## Steps
- [x] Read the blueprint: `git show 216d88ca` in this repository (branch `bench/routing-C-t1`), its three `.claude/agents/*.md` files and its "Model routing (who does what)" section of `CLAUDE.md`.
- [x] Add the three agents to `generate-adapters.py`, taking the blueprint's wording and removing what is specific to this repository.
- [x] Choose the template-owned file that holds the rule. `tools/instructions/LIFECYCLE.md` or `tools/adapters/ADAPTER.md` are the likely homes; pick one and point to it from the others.
- [x] Update the hint hook, HC-008 in HOOKS.md and ADAPTER.md.
- [x] Add the hint case to `test-hooks.sh`; run it and `generate-adapters.py --check`.
- [x] Commit in project-os, local only.

## Outcome

Done 2026-11-20 in `~/Dev/repos/project-os`, commit `0c9f822`, local and not pushed. `generate-adapters.py` writes five sub-agents. The three new ones are `implementer` (pinned to `claude-opus-5-5`), `closer` and `scout` (both `claude-sonnet-5-5`), with a Codex profile each that pins nothing. For a task in progress the per-prompt line now reads: hand a run of more than about ten tool calls to a subagent with the note's path, code to 'implementer', close-out to 'closer', bulk reading to 'scout'.

Two things differ from the wording above.

- The rule is stated once in `tools/adapters/claude-code/ADAPTER.md`, under "Delegation and model pins" ("Who does the work"). It is not in `LIFECYCLE.md`: that file was one word under its 1,000-word budget and the first draft took it to 1,121. A session meets the rule through the per-prompt line, the agent descriptions and the reminder of [[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model|TASK-0829]].
- The test that the hint names `implementer`, `closer` and `scout` is in the new `tools/scripts/test-handover.sh`, not in `test-hooks.sh`. project-os-dev's TST-0007 cites `test-hooks.sh`'s assertions by position, so nothing was added to that file.

One thing was added that the task did not list. `generate-adapters.py --install-hooks` used to leave an existing `hooks` key alone, so a hook added to the template later never reached a repository that already had hooks; project-os's own settings lacked `session-touch.sh` for that reason. It now adds each template hook the key lacks and changes nothing else. `--force-hooks` still replaces the key.

Checked in project-os on 2026-11-20: `bash tools/scripts/test-hooks.sh` 109 assertions, 0 failures; `bash tools/scripts/test-handover.sh` 50 assertions, 0 failures; `python3 tools/scripts/generate-adapters.py --check` reports all 74 generated files current; `bash tools/scripts/test-word-budgets.sh` 3 assertions, 0 failures.

## Notes
All work is upstream; this repository receives it in [[TASK-0830-This-Repository-Runs-Fable-In-Front|TASK-0830]]. The blueprint's closer names this repository's capability register in its step 3; that line stays in this repository's `CLAUDE.md`, which already states the rule ("A sibling application tracks this cockpit's capability").

The main session uses no `model` override when it starts these agents; the pin in the agent file decides ([[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model|TASK-0829]] enforces this).

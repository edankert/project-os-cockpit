---
type: "[[task]]"
id: TASK-0828
aliases: ["TASK-0828"]
title: "project-os generates the implementer, closer and scout sub-agents, and the per-prompt hint names them"
status: doing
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
tests: []
---

# project-os generates the implementer, closer and scout sub-agents, and the per-prompt hint names them

## Definition of Done
- [ ] In `~/Dev/repos/project-os`, `tools/scripts/generate-adapters.py` emits `implementer` (pinned to `claude-opus-5-5`), `closer` and `scout` (both pinned to `claude-sonnet-5-5`) beside `planner` and `independent-reviewer`, for Claude Code; for Codex it emits the three profiles without pins.
- [ ] The upstream `closer` is generic. It names no file that only this repository has, such as `docs/reference/cockpit-capability-register.md`; a repository with such an obligation states it in its own `CLAUDE.md`.
- [ ] `tools/adapters/claude-code/hooks/model-routing-hint.sh` names `implementer` when the focus task is at `doing`, and names `closer` and `scout` where they apply.
- [ ] The rule for who does what (the main session talks, scopes and judges; any run of more than about ten tool calls goes to a sub-agent) is written once, in one template-owned file, and the agent files and the hint point to it rather than restating it.
- [ ] HOOKS.md HC-008 and ADAPTER.md "Delegation and model pins" describe the five agents and the new hint.
- [ ] `bash tools/scripts/test-hooks.sh` in project-os passes and has a case for the hint naming `implementer`.
- [ ] `python3 tools/scripts/generate-adapters.py --check` in project-os reports nothing drifted.

## Steps
- [ ] Read the blueprint: `git show 216d88ca` in this repository (branch `bench/routing-C-t1`), its three `.claude/agents/*.md` files and its "Model routing (who does what)" section of `CLAUDE.md`.
- [ ] Add the three agents to `generate-adapters.py`, taking the blueprint's wording and removing what is specific to this repository.
- [ ] Choose the template-owned file that holds the rule. `tools/instructions/LIFECYCLE.md` or `tools/adapters/ADAPTER.md` are the likely homes; pick one and point to it from the others.
- [ ] Update the hint hook, HC-008 in HOOKS.md and ADAPTER.md.
- [ ] Add the hint case to `test-hooks.sh`; run it and `generate-adapters.py --check`.
- [ ] Commit in project-os, local only.

## Notes
All work is upstream; this repository receives it in [[TASK-0830-This-Repository-Runs-Fable-In-Front|TASK-0830]]. The blueprint's closer names this repository's capability register in its step 3; that line stays in this repository's `CLAUDE.md`, which already states the rule ("A sibling application tracks this cockpit's capability").

The main session uses no `model` override when it starts these agents; the pin in the agent file decides ([[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model|TASK-0829]] enforces this).

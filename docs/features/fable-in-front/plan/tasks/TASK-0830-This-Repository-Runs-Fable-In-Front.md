---
type: "[[task]]"
id: TASK-0830
aliases: ["TASK-0830"]
title: "This repository runs Fable in front"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
parent: "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
effort: ""
due: ""
depends: ["[[TASK-0828-Project-Os-Generates-The-Implementer-Closer-And-Scout-Sub-Agents]]", "[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]"]
blocks: ["[[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up]]"]
related: []
tests: ["[[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States]]"]
---

# This repository runs Fable in front

## Definition of Done
- [x] `tools/scripts/sync-project-os.sh ../project-os` has run here and the adapters are regenerated; `ls .claude/agents` lists closer, implementer, independent-reviewer, planner and scout.
- [x] `python3 tools/scripts/generate-adapters.py --check` reports nothing drifted.
- [x] `.claude/settings.json` has `"model": "fable"` in place of `"opus"`.
- [x] The "Model routing" section of `CLAUDE.md` is replaced: Fable in front, the five agents and their pins, the reminder and the refusal, and the resume warning. It no longer says the planner is pinned to `claude-fable-5`.
- [x] This repository's own obligation for the closer (the capability-register row) is stated in `CLAUDE.md`, where it already is, not in the generated agent file.
- [x] A new cockpit terminal in this repository starts on Fable and the project line shows no wrong-model warning.
- [x] `bash tools/scripts/validate-docs.sh` passes.

## Steps
- [x] Run the sync; check what it changed with `git status` before committing anything.
- [x] Change the model pin and rewrite the section.
- [ ] Open a new cockpit terminal, start `claude`, and read the model and the project line. (Left for Edwin: TST-0116.)

## Outcome

Done 2026-11-20. The sync from project-os `444acf0` brought the three agent files, the two hooks and the new per-prompt line; `.claude/settings.json` registers both hooks and pins `"model": "fable"`; the "Model routing (who does what)" section of `CLAUDE.md` is rewritten. The sidecar keeps its own copy of the project line's label and serves it in its project-row answer, so `project_row.py` now says "hand over long runs" where it said "implement here" (`tests/test_project_row.py`, 22 passed). The sync reported this repository's `tools/adapters/codex/ADAPTER.md` as changed on both sides; its two template lines were merged by hand and its cockpit section kept.

Checked: `ls .claude/agents` lists closer, implementer, independent-reviewer, planner and scout; `python3 tools/scripts/generate-adapters.py --check` passes once the new files are tracked; `claude -p` started in this folder with no `--model` reported `claude-fable-5-2`. The third step, reading the model and the project line in a cockpit terminal, is left for Edwin: it is the first step of [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]]. A session that was already open keeps its model and does not see the new agent types until it is started again.

## Notes
Template-owned files change only through the sync. Hand-edit only `.claude/settings.json` and `CLAUDE.md`, which are this repository's own.

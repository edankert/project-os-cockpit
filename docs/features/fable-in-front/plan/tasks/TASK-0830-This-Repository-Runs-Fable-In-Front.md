---
type: "[[task]]"
id: TASK-0830
aliases: ["TASK-0830"]
title: "This repository runs Fable in front"
status: backlog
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
tests: []
---

# This repository runs Fable in front

## Definition of Done
- [ ] `tools/scripts/sync-project-os.sh ../project-os` has run here and the adapters are regenerated; `ls .claude/agents` lists closer, implementer, independent-reviewer, planner and scout.
- [ ] `python3 tools/scripts/generate-adapters.py --check` reports nothing drifted.
- [ ] `.claude/settings.json` has `"model": "fable"` in place of `"opus"`.
- [ ] The "Model routing" section of `CLAUDE.md` is replaced: Fable in front, the five agents and their pins, the reminder and the refusal, and the resume warning. It no longer says the planner is pinned to `claude-fable-5`.
- [ ] This repository's own obligation for the closer (the capability-register row) is stated in `CLAUDE.md`, where it already is, not in the generated agent file.
- [ ] A new cockpit terminal in this repository starts on Fable and the project line shows no wrong-model warning.
- [ ] `bash tools/scripts/validate-docs.sh` passes.

## Steps
- [ ] Run the sync; check what it changed with `git status` before committing anything.
- [ ] Change the model pin and rewrite the section.
- [ ] Open a new cockpit terminal, start `claude`, and read the model and the project line.

## Notes
Template-owned files change only through the sync. Hand-edit only `.claude/settings.json` and `CLAUDE.md`, which are this repository's own.

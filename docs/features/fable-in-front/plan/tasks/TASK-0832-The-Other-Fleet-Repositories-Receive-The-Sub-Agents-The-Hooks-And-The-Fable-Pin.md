---
type: "[[task]]"
id: TASK-0832
aliases: ["TASK-0832"]
title: "The other fleet repositories receive the sub-agents, the hooks and the Fable pin"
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
blocks: []
related: []
tests: []
---

# The other fleet repositories receive the sub-agents, the hooks and the Fable pin

## Definition of Done
- [ ] In each of the other repositories under `~/Dev/repos` that have a `SNAPSHOT.yaml`, `tools/scripts/sync-project-os.sh ../project-os` has run, followed by one local commit that names only the synced files. Nothing is pushed.
- [ ] `"model": "opus"` is `"fable"` in the three other repositories that pin a model: project-os, project-os-deck and project-os-bench.
- [ ] A repository whose synced files were already dirty before the sync is skipped and listed with its dirty files.
- [ ] The report lists every repository with one of: committed (with the commit hash), skipped (with the reason).

## Steps
- [ ] List the repositories again before starting; on 2026-11-20 there were 16 with a `SNAPSHOT.yaml`, this one included.
- [ ] For each: check the synced paths are clean, run the sync, commit with `close-out-commit.sh` naming the paths (never `git add -A`, never `--no-verify`).
- [ ] For the three pinned repositories, change the pin in the same commit.

## Notes
project-os is the source of the sync, so it has nothing to sync from; it only gets the pin change, which can go in the TASK-0828 or TASK-0829 commit there. The 12 repositories without a pin already run Fable through Edwin's own `~/.claude/settings.json` (`"model": "fable"`, read 2026-11-20), so they get no pin.

One fleet repository's only remote is a server path, and pushing it deploys a live website (CLAUDE.md, "Close-out commits its own work"). This task pushes nothing.

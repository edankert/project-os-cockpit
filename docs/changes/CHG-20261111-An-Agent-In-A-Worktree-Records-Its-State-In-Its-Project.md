---
type: "[[change]]"
id: CHG-20261111-An-Agent-In-A-Worktree-Records-Its-State-In-Its-Project
title: "An agent working in a .claude/worktrees/ checkout records its state in the project that owns it"
status: merged
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source: ["[[TASK-0815-An-Agent-In-A-Worktree-Lights-Its-Projects-Card]]"]
commit: ""
pr: ""
impacts: ["desktop/src/ipc/app-settings.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[FEAT-0027-External-Session-Signal]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261111-A-Worker-Card-And-A-Project-Card-Show-A-Session-Going-Cold]]"]
---

# An agent in a worktree records its state in its project

## Summary

An agent working in a `.claude/worktrees/agent-*` checkout now lights its project's card. Before this change its hook events went to the worktree's own `.cockpit/` folder, where nothing reads them, so the project card could say "waiting" while the agent worked. Your Trainer had 38 such files.

The cause was the agent-state hook the cockpit installs in `~/.claude/settings.json`, which runs for every repo. It finds the project by walking up to the nearest `SNAPSHOT.yaml`, and a worktree is a full checkout with its own. The hook now starts its walk above `.claude/worktrees/`. The event then goes to the project's sidecar when one runs, else to the project's `.cockpit/agent-state.json`, as an event from the project folder always did.

## Choices made

- **Only `.claude/worktrees/` is skipped.** That is where Claude Code puts an agent's worktree. A project nested inside another one for any other reason keeps its own state, as before.
- **The stray files are left alone.** They are inside worktrees, which are removed as their agents finish, and nothing reads them.

## Impact

- **External hook**: `find_root` in the generated `agent-state-hook.py` cuts the working folder at `.claude/worktrees/` before walking up. `hookScript` in `app-settings.ts` is now exported, for its test.
- **Installed copy**: the cockpit rewrites the installed script at every launch while the setting is on, so the fix takes effect at the next restart. Nothing in `~/.claude/settings.json` changes.
- **Capability register**: `shell.settings` gains a dated line.

## Verification

- `desktop/tests/external-hook-root.test.mjs` builds the script with the real `hookScript()` and runs it with `python3` on a temporary project with a worktree. A Stop event from inside the worktree, and from the worktree folder itself, writes `repo/.cockpit/agent-state.json` and nothing in the worktree. One from `docs/` is unchanged, and one from outside a project writes nothing.
- With the cut removed, 2 of the 4 tests fail.
- Desktop suite: 529 passed. A first full run had one failure in `shell-secret.test.mjs` (a sidecar port test, untouched here); it passed five times alone and in the second full run.

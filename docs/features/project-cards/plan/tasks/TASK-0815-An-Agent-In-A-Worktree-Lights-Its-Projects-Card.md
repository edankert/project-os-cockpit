---
type: "[[task]]"
id: TASK-0815
aliases: ["TASK-0815"]
title: "An agent working in a .claude/worktrees/ checkout records its state in its project's folder, not the worktree's"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Edwin, 2026-11-11, in the bar (card 980ed156c507, recorded in FEAT-0168's Decision record): \"Accept — option 1: Fix the hook (Recommended)\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0027-External-Session-Signal]]", "[[TASK-0814-A-Project-Cards-Dot-Stops-Pulsing-When-Its-Session-Goes-Cold]]"]
tests: []
---

# An agent in a worktree records its state in its project's folder

While an agent works in a `.claude/worktrees/agent-*` checkout, its project's card can say the session is waiting when work is going on. Your Trainer had 38 worktrees, each with its own `.cockpit/agent-state.json`, the newest written at 14:29 on 2026-11-11.

The cause is the agent-state hook the cockpit installs in `~/.claude/settings.json` (FEAT-0027), which runs for every repo. It finds the project by walking up from the event's working folder to the nearest `SNAPSHOT.yaml`. A worktree is a full checkout of the project, `SNAPSHOT.yaml` included, so the walk stops in the worktree. The worktree has no `.cockpit/url`, so the hook cannot reach the sidecar and writes the state file inside the worktree, where nothing reads it.

Now the hook starts its walk above `.claude/worktrees/`, so a worktree's events go to the project that owns it: to its sidecar when one runs, else to its `.cockpit/agent-state.json`. An agent working in the project folder itself already went there, so this makes the two the same.

The cockpit rewrites the installed hook script at every launch while the setting is on, so the fix reaches the running hook at the next restart. The 38 stray files in Your Trainer's worktrees are harmless and go when each worktree is removed.

## Definition of Done

- [x] `find_root` in the hook script that `hookScript()` in `app-settings.ts` writes starts above a `.claude/worktrees/` component of the working folder. *Evidence:* `WORKTREES` and the cut at the top of `find_root`; `hookScript` is exported for the test.
- [x] A test runs the generated script against a temporary project with a worktree, and shows the state file lands in the project's `.cockpit/`, not the worktree's; a folder outside any worktree is unchanged. A mutation fails the test. *Evidence:* `desktop/tests/external-hook-root.test.mjs` runs the script `hookScript()` builds with `python3`: from inside a worktree and from the worktree folder the file lands in `repo/.cockpit/`; from `docs/` it is unchanged; outside a project nothing is written. With the cut removed, 2 of its 4 tests fail. Desktop 529 passed.
- [x] The register has a dated line, and a change note is written. *Evidence:* dated line on `shell.settings`; [[CHG-20261111-An-Agent-In-A-Worktree-Records-Its-State-In-Its-Project]].

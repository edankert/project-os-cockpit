---
type: "[[change]]"
id: CHG-20261029-AB-The-Push-Button-Waits-For-The-Pre-Push-Tests
aliases: ["CHG-20261029-AB-The-Push-Button-Waits-For-The-Pre-Push-Tests"]
title: "The push button waits for the pre-push tests instead of killing the push after a minute"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0806-The-Push-Button-Waits-For-The-Pre-Push-Tests]]"]
commit: "c9c5b03"
impacts: ["desktop/src/ipc/git.ts", "desktop/src/renderer/renderer.ts"]
---

# The push button waits for the pre-push tests

The Push button now waits up to 20 minutes for `git push`, long enough for the repo's pre-push tests to finish. Before, the shell killed `git push` after 60 seconds, in the middle of those tests, so nothing was pushed. Edwin found it on 2026-10-29: two presses, and GitHub still had none of the 147 commits on main.

## What changed
- `git push` may take the pre-push budget plus five minutes: 20 minutes by default, or `PROJECT_OS_PREPUSH_BUDGET` plus five when that is set in the shell's environment (`pushTimeoutMs` in `desktop/src/ipc/git.ts`).
- A push stopped by that limit says "git push was stopped after N minutes while the pre-push tests were running; nothing was pushed", instead of Node's "Command failed" line.
- While it waits, the button reads "Pushing… tests run first", and its tooltip says to watch them with `python3 tools/scripts/test-status.py`.

## Verification
- `desktop/tests/git-state.test.mjs`: the default limit is above the 15-minute budget; a push whose hook outlasts a short limit is reported as stopped and the remote is unchanged; one within the limit reaches the remote. Each fails when its part of the fix is undone.
- Desktop suite: 503 passed, 0 failed.

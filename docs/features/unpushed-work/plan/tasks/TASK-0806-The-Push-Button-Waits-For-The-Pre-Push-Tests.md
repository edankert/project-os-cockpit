---
type: "[[task]]"
id: TASK-0806
aliases: ["TASK-0806"]
title: "The push button waits for the pre-push tests instead of killing the push after a minute"
status: done
phase: "[[PHASE-030-Obligations-Go-Home]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Edwin, 2026-10-29: \"The push button in the overview page does not work!\""]
parent: "[[FEAT-0100-Unpushed-Work-Needs-A-Person]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The push button waits for the pre-push tests

Pressing Push on the overview pushed nothing. Edwin pressed it twice on 2026-10-29, at 22:28 and 22:30, and GitHub still has none of the 147 commits on main.

The cause: the shell runs `git push` with a 60-second limit (`run` in `desktop/src/ipc/git.ts`, `timeout = 60_000`, set by FEAT-0055 on 2026-07-30). The repo's pre-push hook runs every test note's command before git sends anything, within a budget of 15 minutes (`prepush.budget_minutes`, or `PROJECT_OS_PREPUSH_BUDGET`). Both of Edwin's runs in `.project-os/runs/` passed 13 and 14 commands and stopped about 60 seconds in, when the shell killed `git push`. No test failed. Every fleet repo with this hook fails the same way once its tests take more than a minute.

## Definition of Done
- [x] `git push` gets a limit of the pre-push budget plus five minutes: 20 minutes by default, more when `PROJECT_OS_PREPUSH_BUDGET` is set in the shell's environment.
- [x] A push stopped by that limit says so, in words: it names the limit and that the pre-push tests were running. It no longer shows Node's "Command failed" line.
- [x] The button says the tests run first while it waits, and its tooltip says how to watch them.
- [x] Tests against real repositories: a push whose hook outlasts a short limit is reported as stopped, and one within the limit reaches the remote. A test pins the default limit above the 15-minute budget.

## Files it touches
- `desktop/src/ipc/git.ts`: the push's limit and its error.
- `desktop/src/renderer/renderer.ts`: `runPush`'s label.
- `desktop/tests/git-state.test.mjs`.

## Not changed
- A budget set in the repo's own config (`prepush.budget_minutes`) is not read by the shell. The default 15-minute budget is what every fleet repo uses today; a repo that raises it should also set `PROJECT_OS_PREPUSH_BUDGET`.

## Result

Done 2026-10-29 in [[CHG-20261029-AB-The-Push-Button-Waits-For-The-Pre-Push-Tests]]. Three new tests in `desktop/tests/git-state.test.mjs` run real repositories with a sleeping pre-push hook; setting the limit back to a minute fails one, and dropping the stopped message fails another. Desktop suite 503 passed. The running cockpit needs a restart before the button uses it.

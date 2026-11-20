---
type: "[[task]]"
id: TASK-0826
aliases: ["TASK-0826"]
title: "The external-hook tests pass in a terminal where COCKPIT_NO_INSTRUMENT is set, because they no longer hand it to the hook they run"
status: done
phase: "[[PHASE-007]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["Full Python run for TASK-0825, 2026-11-20: 6 hook tests failed in a session with COCKPIT_NO_INSTRUMENT=1 and passed with it unset"]
parent: "[[FEAT-0027-External-Session-Signal]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0825-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter]]", "[[TASK-0146]]"]
tests: []
---

# The hook tests pass in a terminal that turned instrumentation off

**Six tests failed whenever the Python suite ran in a shell with `COCKPIT_NO_INSTRUMENT=1`**: five in `tests/test_external_hook.py` and `test_external_hook_stale_url_self_heals` in `tests/test_identity_guard.py`. Found in the full run for TASK-0825, where the session had the variable set.

## The cause

Each test runs the agent-state hook that `desktop/src/ipc/app-settings.ts` ships, in a subprocess that inherits the test's environment. The hook's first act is to exit when `COCKPIT_NO_INSTRUMENT` is set; that is the off switch. So the hook wrote nothing, and each test then found no session or no state file. The code was right; the tests depended on the shell they were started from.

## The change

Both modules gain an autouse fixture that removes `COCKPIT_NO_INSTRUMENT` from the test process's environment, so the hook they start never sees it. Nothing else changes, and no product code changes.

## Definition of Done

- [x] The six tests pass with `COCKPIT_NO_INSTRUMENT=1` set in the shell. *Evidence:* before the fixture, the six failed in a session with `COCKPIT_NO_INSTRUMENT=1` set and passed with it unset; after it, `tests/test_external_hook.py`, `tests/test_identity_guard.py` and `tests/test_cross_repo_links.py` give 34 passed with `COCKPIT_NO_INSTRUMENT=1` set.

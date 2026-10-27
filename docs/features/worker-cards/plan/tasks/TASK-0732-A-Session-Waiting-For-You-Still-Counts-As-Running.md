---
type: "[[task]]"
id: TASK-0732
aliases: ["TASK-0732"]
title: "A Claude session waiting for you still counts as running while its process is alive, however long it waits and across a cockpit restart"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'the workers sections shows no session running but this is wrong there is clearly a section running.'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "M"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# A session waiting for you still counts as running

The workers section in your-trainer said "No session is running in this project." A Claude session was running there, in the cockpit's own terminal (process 27400, session `18e8b627`), waiting for Edwin's reply since 09:57 UTC.

Two rules in the sidecar's session tracker (`agent_hooks.py`) dropped it:

1. **The 10-minute cutoff.** A session counts as running only if a hook event arrived in the last 10 minutes (`COCKPIT_AGENT_SESSION_TTL_SECONDS`, default 600). A session waiting for you sends no events, so after 10 minutes it was gone.
2. **The start-up rule.** A starting sidecar marks every session on record as ended (`_seed`), so a dead one cannot appear live. The two cockpit restarts today started a fresh sidecar, which closed this session.

Both rules guess, from silence, whether a process is alive. Claude itself writes the answer: a running Claude keeps `~/.claude/sessions/<pid>.json` with its `sessionId`, `cwd` and `procStart`, and updates `sessionId` when `/clear` starts a new session in the same process.

## Definition of Done

- [x] A session counts as running when Claude's process file names it, the process is alive, and its start time matches the file's `procStart`. A reused process id is not mistaken for it. *Evidence:* `claude_processes.read_running_sessions` counts a file only when `ps` shows its pid alive with the same start time as `procStart`; a reused pid (different start), a missing process and a broken or incomplete file do not count (test 1). On this machine it found all 9 running sessions, your-trainer's `18e8b627` among them.
- [x] Without such a file, the 10-minute rule applies as before. Nothing else changes for Codex sessions. *Evidence:* a tracker with no reader, or a failing one, keeps the ten-minute rule (test 6); Codex session ids never appear in Claude's files.
- [x] The same rule applies everywhere the tracker decides "live": the shown session, the session list, and the dispatch guard. *Evidence:* `_is_live_locked` decides for `_live_session_locked` (the shown session), `sessions_payload` and `dispatch_history`; the start-up rule (`_seed`) keeps a running session open and holds deliveries only for the ended ones. Tests 5, 8 and 9.
- [x] Reading the files is bounded: one `ps` call for all the process ids, cached for a few seconds, and never raised as an error. *Evidence:* one `ps -o pid=,lstart=` call for every file, run in English and UTC, its answer cached 5 s; any error is an empty answer.
- [x] Risk: the files are Claude's own, not a published format. A `RISK-*` records that, and that a changed format only falls back to the 10-minute rule. *Evidence:* [[RISK-0015-A-Running-Session-Is-Read-From-Claudes-Own-Process-Files]].
- [x] Tests: the tracker with a fake process list (running, ended, reused pid, `/clear`, no file), and the reader against files on disk. *Evidence:* `tests/test_claude_processes.py`, 10 tests; 10 mutations each fail one. Full suite 2414 passed, 17 skipped; its 3 other failures were `test_fleet_validate.py` validating `HEAD`, where the snapshot named this note before it was committed, and pass after this commit. Register: dated line on `api.read.agents`; [[CHG-20261027-A-Session-Waiting-For-You-Still-Counts-As-Running]].

## Handoff (2026-10-27, mid close-out; closed the same evening)

- **Done:** `claude_processes.py` (the reader), the tracker's `_is_live_locked` and start-up rule, the server passing the reader in, `tests/test_claude_processes.py` (10 tests, 10 mutations each fail one), [[RISK-0015-A-Running-Session-Is-Read-From-Claudes-Own-Process-Files]], [[CHG-20261027-A-Session-Waiting-For-You-Still-Counts-As-Running]] (written, not committed).
- **Next:** the full Python suite is running; when it reports green, tick the boxes with that count, add the register line on `api.read.agents`, commit, then ask Edwin whether to restart the cockpit.
- **Set aside:** sending Claude's process id from the hook (the hook is spawned through a shell, so its parent is not Claude); treating any waiting session as live without a process check (a crashed Claude would show as waiting for good).

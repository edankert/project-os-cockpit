---
type: "[[change]]"
id: CHG-20261027-A-Session-Waiting-For-You-Still-Counts-As-Running
title: "A Claude session waiting for you still counts as running while its process is alive, however long it waits and across a cockpit restart"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0732-A-Session-Waiting-For-You-Still-Counts-As-Running]]"]
commit: "d59a781"
pr: ""
impacts: ["src/project_os_cockpit/claude_processes.py", "src/project_os_cockpit/agent_hooks.py", "src/project_os_cockpit/server.py"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[RISK-0015-A-Running-Session-Is-Read-From-Claudes-Own-Process-Files]]"]
---

# A session waiting for you still counts as running

## Summary

A Claude session that is waiting for your reply now stays on its project's worker cards and project card for as long as its Claude process runs. Before this, it disappeared ten minutes after its last action, and a cockpit restart ended it. On 2026-10-27 the your-trainer session had waited for Edwin for eleven hours in the cockpit's own terminal, and its workers section said "No session is running in this project."

Two rules in the sidecar's session tracker did that:

- **The ten-minute rule.** A session counted as running only if a hook event had arrived in the last ten minutes. A session waiting for you sends none.
- **The start-up rule.** A starting sidecar marked every session on record as ended, so that a dead one could not appear live. Each cockpit restart starts fresh sidecars, so it ended every waiting session.

Both guess from silence. Claude itself keeps a file for each running process, `~/.claude/sessions/<pid>.json`, naming its session and when the process started. The tracker now also counts a session as running while such a file names it, its process is alive, and that process started when the file says. A sidecar starting up keeps such a session open instead of ending it.

A session that sent its session-end event is still ended, whatever its process does. When Claude's files are missing or unreadable, the ten-minute rule applies as before.

## Risk scan

- **A new dependency on an unpublished format:** Claude's per-process files. [[RISK-0015-A-Running-Session-Is-Read-From-Claudes-Own-Process-Files]] records it. A changed format makes the reader find nothing, so sessions fall back to the ten-minute rule. A dead session is never shown as running.
- **Runtime:** one `ps` call per five seconds at most, for all of Claude's files at once, cached between snapshots.
- No new variable or configuration. The reader honours `CLAUDE_CONFIG_DIR`, as Claude does.

## Verification

- `tests/test_claude_processes.py`, 10 tests: a file counts only while its own process runs (a reused process id, a crash's leftover file, a broken or incomplete file do not count); `ps` is asked in English and UTC; a waiting session stays live past ten minutes and drops when its process goes; a session-end is not undone; a restart keeps the running session and ends the rest; the dispatch guard sees it; a failing reader leaves the ten-minute rule; the sidecar passes in the real reader. 10 mutations each fail a test.
- On this machine the reader found all 9 running Claude sessions, among them your-trainer's `18e8b627`.

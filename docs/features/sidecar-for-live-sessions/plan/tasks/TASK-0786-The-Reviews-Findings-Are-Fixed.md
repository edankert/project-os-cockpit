---
type: "[[task]]"
id: TASK-0786
aliases: ["TASK-0786"]
title: "The review's findings on FEAT-0171 are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-one independent review of FEAT-0171 (two reviewers, clean context, 2026-10-29), commits 9e3af22 and f715919"]
parent: "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]", "[[TASK-0784-A-Sidecar-Started-Beside-Another-Never-Takes-Its-Port-Or-Its-Health-Check]]"]
tests: ["[[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
---

# The review's findings on FEAT-0171 are fixed

Two reviewers read FEAT-0171's commits from a clean context on 2026-10-29. Each box below is one of their findings.

## Definition of Done
- [x] **9. Only a process named exactly `claude` is found.** A Claude Code that `ps` shows by its version path (`~/.local/share/claude/versions/2.1.312`), or that runs as `node …/cli.js`, also gives its project a sidecar. Tested with process tables of each shape.
- [x] **10. The reuse test counts spawns.** "a sidecar started for a live session does not open the project, and opening it reuses it" asserts that one child is alive and the port is unchanged, not that `spawn` ran once. The three files `live-sessions`, `shell-secret` and `sidecar-write` pass together five runs in a row.
- [x] Each fix is broken on purpose and a test fails; the change is restored and the tests pass.

## Steps
- [x] Read the process table's command line instead of the executable name alone.
- [x] Rewrite the reuse test's assertions.
- [x] Run the three files together five times.

## Notes
The review table, with each finding's verdict, is in FEAT-0171's `## Review` section.

## Result (2026-10-29)

- **Finding 9.** `ps -A -o pid=,ppid=,command=` replaces `comm=`, and `isClaudeCommand` in `desktop/src/ipc/live-sessions.ts` accepts `claude` or any path ending in `/claude`, a path under `/claude/versions/`, and `node` running `@anthropic-ai/claude-code/cli.js` or a `claude` link. The new test feeds it each shape, plus Codex, the Claude desktop app, a bare `node` and an unrelated node script, and a process table with one pane of each new shape.
- **Finding 10.** The reuse test asserts one live child, the same address before and after opening, and no spawn after the first start. The three files `live-sessions`, `shell-secret` and `sidecar-write` passed together five runs out of five (13 tests each run).
- **Mutations, each failing a test:** the version-path shape removed; the node shape removed; opening a project starting a new sidecar instead of reusing it (the reuse test fails).
- Change note: [[CHG-20261029-O-A-Signed-Write-Is-Always-Edwins-And-A-Framed-Page-Never-Has-The-Sidecars-Origin]].

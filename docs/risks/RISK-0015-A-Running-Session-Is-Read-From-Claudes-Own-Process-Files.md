---
type: "[[risk]]"
id: RISK-0015
aliases: ["RISK-0015"]
title: "Whether a Claude session is still running is read from Claude's own per-process files, which Claude can move or reshape in any release"
status: open
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[TASK-0732-A-Session-Waiting-For-You-Still-Counts-As-Running]]"]
likelihood: medium
impact: low
mitigation:
  - "Anything the reader cannot read, it leaves out: the tracker then falls back to the ten-minute rule it used before"
  - "A file counts only when its process is alive and started when the file says, so a changed or stale file cannot make a dead session look live"
related: ["[[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input]]"]
---

# A running session is read from Claude's own process files

## Description

The sidecar decides whether a Claude session is still running partly from `~/.claude/sessions/<pid>.json` ([[TASK-0732-A-Session-Waiting-For-You-Still-Counts-As-Running|TASK-0732]]). Claude writes one of these files per running process, with its `pid`, `sessionId`, `cwd` and `procStart`. Without them, a session waiting for your reply sends no hooks and drops off the worker cards after ten minutes, and a cockpit restart ends it.

These files are Claude's own, not a published format. Seen on Claude 2.1.308 and 2.1.310 on 2026-10-27. A release can move them, rename the fields, or change how `procStart` is written.

## What happens when they change

- **Moved or renamed:** the reader finds nothing, and the tracker falls back to the ten-minute rule. A long-waiting session drops off its card again, as before TASK-0732. Nothing shows wrongly.
- **`procStart` written differently:** no file matches its process's start time, so the reader again finds nothing. The comparison uses `ps -o lstart=` in English and UTC (`TZ=UTC LC_ALL=C`), which is how 2.1.310 writes it.
- **A stale file whose process id is reused:** the start times differ, so it does not count.

The failure direction is always "not shown as running", never "shown as running when dead".

## Mitigation

- The reader returns nothing for anything it cannot parse, and the tracker treats a failing reader as no answer (`tests/test_claude_processes.py`).
- If the cards stop showing long-waiting sessions after a Claude upgrade, check `~/.claude/sessions/` first, and compare one file's `procStart` with `TZ=UTC LC_ALL=C ps -o lstart= -p <pid>`.

---
type: "[[task]]"
id: TASK-0701
aliases: ["TASK-0701"]
title: "A note a worker reads or writes through a shell command, such as cat, grep, sed or a redirect, counts as a ticket it read or wrote"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["Edwin 2026-10-26: 'btw. we need to track cat and grep as well.'"]
parent: "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
effort: "S"
due: ""
depends: ["[[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]]"]
blocks: []
related: []
tests: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
---

# A note read or written through a shell command counts as a ticket

Until now a worker's row listed a note only when the worker used the Read tool or an edit tool on it. An agent that ran `cat docs/…/TASK-0700-….md` or `grep -n Verification docs/…/FEAT-0163-….md` read the note, but the row did not show it. Edwin asked for those reads to count (2026-10-26: "we need to track cat and grep as well").

## What counts

The sidecar reads the `Bash` call's command at PreToolUse, as it reads a Read call's path. Claude Code and Codex both send a shell command as `Bash`.

- **A read** is a note named as an argument to a command that reads files: `cat`, `head`, `tail`, `less`, `more`, `bat`, `nl`, `sed`, `awk`, `grep`, `egrep`, `fgrep`, `rg`, `ag`, `wc`, `cut`, `sort`, `uniq`, `diff`, `cmp`, `jq`, `yq`. A note fed in with `<` is a read too.
- **A write** is a note that is the target of `>` or `>>`, an argument to `tee`, or an argument to `sed -i`. A write to a note that does not exist yet is a create, as with the Write tool.
- **A glob** such as `docs/features/*/plan/tasks/TASK-0700*.md` counts each note it matches, at most 20.
- **`cd` earlier in the same command** moves where a relative path is read from.
- **A note is matched as before**: by the ID in its file name, under this docs root or the docs folder of one of the repository's worktrees.

## What does not count

- **A recursive search over a folder**, such as `grep -rn Verification docs/`. The command names a folder, not a note, and the notes it matched are known only from its output. Counting every match would put dozens of notes on a row for one search.
- **A note opened by a script**, such as `python3 - <<EOF … open('docs/…') … EOF`. A here-document's body is never read as arguments.
- **A command the shell parser cannot split**, for example one with an unbalanced quote. It counts nothing rather than guessing.

## Definition of Done

- [x] `agent_hooks.py` parses a `Bash` command for the notes it reads and writes, on the worker that ran it.
- [x] Tests: each reader, `<`, `>`, `>>`, `tee`, `sed -i`, a glob, `cd`, a pipeline and `&&`, a recursive search, a here-document, an unparseable command, and an agent's call.
- [x] FEAT-0163's Out list loses the shell-read limit, and its In list says what counts. The capability register's `api.read.agents` row gains a dated line.

## Verification (2026-10-26)

- `tests/test_session_tickets.py`, six new tests, all passing; full `pytest` 2358 passed, 13 skipped.
- Ten mutations of `_shell_touches` and its caller, each caught (listed in the change note).
- Change note: [[CHG-20261026-A-Note-Read-Through-Cat-Or-Grep-Shows-On-The-Workers-Row]].
- Not yet seen on a live row: the running cockpit's sidecar still runs the old code until the cockpit restarts.

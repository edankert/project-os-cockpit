---
type: "[[change]]"
id: CHG-20261026-A-Note-Read-Through-Cat-Or-Grep-Shows-On-The-Workers-Row
title: "A note a worker reads through cat, grep or sed, or writes through a redirect, shows on that worker's row"
status: merged
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[TASK-0701-A-Note-Read-Or-Written-Through-A-Shell-Command-Counts-As-A-Ticket]]", "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
commit: "238fb22"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py"]
platforms: []
issues: []
features: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261025-The-Strip-Above-The-Terminal-Shows-What-Each-Worker-Is-Working-On]]"]
---

# A note read through cat or grep shows on the worker's row

## Summary

A worker's row above the terminal now lists a note the worker read with a shell command, such as `cat docs/…/TASK-0700-….md` or `grep -n Verification docs/…/FEAT-0163-….md`. Until now only the Read tool and the edit tools counted, so an agent that read its notes with `cat` or `sed -n` showed none. A note written through a shell command, with `>`, `>>`, `tee` or `sed -i`, counts as a write, or as a create when the note did not exist. Edwin asked for this on 2026-10-26: "we need to track cat and grep as well".

## What counts

- **A read:** a note named as an argument of `cat`, `head`, `tail`, `less`, `more`, `bat`, `nl`, `sed`, `awk`, `grep`, `egrep`, `fgrep`, `rg`, `ag`, `wc`, `cut`, `sort`, `uniq`, `diff`, `cmp`, `jq` or `yq`, or fed in with `<`. This holds in a pipeline and after `&&` or `;` as well.
- **A write:** a note that is the target of `>` or `>>`, an argument of `tee`, or an argument of `sed -i`.
- **A glob** such as `docs/features/*/plan/tasks/TASK-0700*.md` counts each note it matches, at most 20.
- **`cd` earlier in the same command** moves where a relative path is read from.

## What does not count

- **A recursive search over a folder**, such as `grep -rn Verification docs/`. It names a folder, not a note. The notes it matched appear only in its output, and counting every match would fill a row from one search.
- **A here-document's body**, such as a Python script fed in with `<<EOF`. Its text is input to the script, not arguments to a command.
- **A command the shell parser cannot split**, such as one with an unclosed quote, counts nothing.

## Who notices

- **Each worker's row**, for agents and the main session alike. An Explore agent that reads with `cat` now shows its notes.
- **Deck and any other reader of `/api/cockpit/sessions` or `/api/cockpit/state`** get the same `tickets` list as before, with more entries. No field changed shape or meaning.
- **The cockpit needs a restart** to pick this up, because the sidecar runs the code it started with.

## Verification

- `tests/test_session_tickets.py` gains six tests: shell reads (a reader's argument, a pipeline, `cd`, `<`), shell writes and creates (`>>`, `>`, `tee`, `sed -i`), globs and their limit of 20, commands that name no note (a folder, two here-document bodies, an unclosed quote, `git log`, a file that is not a note), an agent's shell read kept on the agent, and a Codex shell read.
- `pytest`: 2358 passed, 13 skipped.
- Mutations, each caught: dropping `tee` from the readers, skipping only the first here-document on a line, ignoring here-documents, lifting the glob limit, ignoring `cd`, ignoring `<`, ignoring `sed -i`, recording a write to a missing note as a write, guessing at an unparseable command, and treating every command as a reader.

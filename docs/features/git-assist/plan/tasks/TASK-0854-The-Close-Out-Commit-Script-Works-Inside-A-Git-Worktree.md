---
type: "[[task]]"
id: TASK-0854
aliases: ["TASK-0854"]
title: "The close-out commit script works inside a git worktree"
status: done
phase: "[[PHASE-021-Git-Is-Not-The-Users-Job]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Found by the main session on 2026-12-29 while closing out FEAT-0189."]
parent: "[[FEAT-0055-Git-Assist]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The close-out commit script works inside a git worktree

`tools/scripts/close-out-commit.sh` looked for git's own files in `.git/`. In a git worktree `.git` is a file, so two things did not work there. The report of snapshot entries added or removed was replaced by two "Not a directory" errors. The refusal to commit during a merge or a rebase never applied.

## Definition of Done

- [x] The script asks git where its files are.
- [x] A test in a worktree shows that the commit prints no error and still reports the snapshot entries, and another that it refuses during a merge. Both fail without the change.

## Evidence

`tests/test_close_out_commit.py` and `tests/test_close_out_snapshot_report.py`.

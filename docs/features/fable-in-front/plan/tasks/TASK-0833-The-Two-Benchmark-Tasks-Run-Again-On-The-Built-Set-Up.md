---
type: "[[task]]"
id: TASK-0833
aliases: ["TASK-0833"]
title: "The two benchmark tasks are run again on the built set-up and the result is recorded"
status: backlog
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
parent: "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
effort: ""
due: ""
depends: ["[[TASK-0830-This-Repository-Runs-Fable-In-Front]]"]
blocks: []
related: []
tests: []
---

# The two benchmark tasks are run again on the built set-up and the result is recorded

## Definition of Done
- [ ] The same two tasks as [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]] ran again from base commit `861364c7`, with the built set-up from TASK-0830 in place of the hand-made one, under the same conditions (throwaway worktrees, `--permission-mode auto`, Code Mode on, effort high, `COCKPIT_NO_INSTRUMENT=1`).
- [ ] A new dated reference note under `docs/reference/` records the method, the costs per task, which sub-agents each session started and how many requests each made, and links [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]].
- [ ] The note answers two questions in its first section: does the cost stay near 1.3 times Opus alone, and did the session hand over the programming.
- [ ] The same correctness checks as the first run were applied to task 1 (the 29-request probe, the full Python suite, the validator, the record).
- [ ] The worktrees and any tmux server are removed afterwards; the task-1 branch is kept.

## Steps
- [ ] Copy the method from the first note.
- [ ] Because `861364c7` is before this feature, add the built agents, hooks, pin and `CLAUDE.md` section to each worktree as one commit before starting the session, as `216d88ca` did for the first run.
- [ ] Price the transcripts with the same table as the first run, and compare with TASK-0831's worker-card split if it is built.

## Notes
One run per set-up. The first note found a 31% difference between two runs that should have cost the same, so a difference smaller than that is not a finding, and the new note should say so.

The previous note's Maintenance line says a later measurement gets its own note; that note is not edited.

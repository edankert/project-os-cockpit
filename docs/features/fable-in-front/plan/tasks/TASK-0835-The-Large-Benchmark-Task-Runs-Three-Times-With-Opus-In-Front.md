---
type: "[[task]]"
id: TASK-0835
aliases: ["TASK-0835"]
title: "The large benchmark task runs three times with Opus in front, to choose the implementer for that mode"
status: doing
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
parent: "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
effort: ""
due: ""
depends: ["[[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up]]"]
blocks: []
related: []
tests: []
---

# The large benchmark task runs three times with Opus in front

## Why

Edwin asked on 2026-11-21 whether a setting could make either Fable or Opus the model he talks to, with no Fable used in the second case. With Opus in front, an `implementer` on Opus 5.5 at high effort is the same model as the main session, so a hand-over no longer lowers the price. Two cheaper implementers were proposed: Sonnet 5.5, or Opus 5.5 at medium effort. Edwin's answer: "measure it first". Nothing is built until this measurement is in.

## Definition of Done
- [ ] Task 1 of [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]] (fix ISS-0324 end to end) ran three times from base commit `861364c7`, each with Opus 5.5 as the main session and the built sub-agents, hooks and `CLAUDE.md` routing section added as one commit before the session starts. The conditions are those of [[REFERENCE-MODEL-ROUTING-RERUN-20261120]]: a throwaway worktree, `--permission-mode auto`, Code Mode on, effort high for the main session, `COCKPIT_NO_INSTRUMENT=1`.
- [ ] The three runs differ only in the `implementer`: (F) Opus 5.5 at the session's effort, (G) Sonnet 5.5, (H) Opus 5.5 at medium effort. The `closer` and `scout` stay on Sonnet 5.5 in all three. In each worktree the pin is `"model": "opus"` and the routing section of `CLAUDE.md` names Opus as the main model and the run's own implementer.
- [ ] For run H the note says how medium effort was set and what shows that it took effect. If nothing can show it, the note says so plainly.
- [ ] A new dated reference note under `docs/reference/` records the method, the cost per run split by main session and each sub-agent with request counts, the session time, and whether the main session handed over the programming. Its first section answers: which implementer is cheapest with Opus in front, how each run compares with Opus alone ($4.81, set-up A) and with Fable in front ($6.25, set-up E), and whether each run's work was correct.
- [ ] The same correctness checks as the earlier runs were applied to each run by the judge, not by the session: the 29-request probe, the full Python suite, the validator, the record.
- [ ] The note says that each set-up ran once and that the first note found 31% between two runs that should have cost the same, so only a larger difference counts.
- [ ] The worktrees and the `routebench` tmux server are removed afterwards; the three branches are kept.

## Steps
- [ ] Copy the method from the two earlier notes. The harness is in the session scratchpad (`run.py`, `analyze.py`, `handover.py`, `prompt-t1.txt`, `probe/`).
- [ ] Build the set-up commit per run from the files on main (`.claude/agents/`, `.claude/hooks/`, `.claude/settings.json`, the "Model routing" section of `CLAUDE.md`), with the pin, the section and the implementer file changed as the run needs. The reminder hook is the fixed one that counts a script as one call (TASK-0834).
- [ ] Run the three sessions, price the transcripts with the first run's `analyze.py`, apply the checks, write the note.

## Notes
The main session checks the figures before anything is reported to Edwin: it prices the transcripts again itself.

Nothing in this task changes the cockpit or the template. The switch and the per-orchestrator table of sub-agent models are a later task, written once the result is known.

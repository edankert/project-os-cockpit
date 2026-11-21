---
type: "[[task]]"
id: TASK-0835
aliases: ["TASK-0835"]
title: "The large benchmark task runs three times with Opus in front, to choose the implementer for that mode"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-21
updated: "2026-11-21"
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
- [x] Task 1 of [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]] (fix ISS-0324 end to end) ran three times from base commit `861364c7`, each with Opus 5.5 as the main session and the built sub-agents, hooks and `CLAUDE.md` routing section added as one commit before the session starts. The conditions are those of [[REFERENCE-MODEL-ROUTING-RERUN-20261120]]: a throwaway worktree, `--permission-mode auto`, Code Mode on, effort high for the main session, `COCKPIT_NO_INSTRUMENT=1`.
- [x] The three runs differ only in the `implementer`: (F) Opus 5.5 at the session's effort, (G) Sonnet 5.5, (H) Opus 5.5 at medium effort. The `closer` and `scout` stay on Sonnet 5.5 in all three. In each worktree the pin is `"model": "opus"` and the routing section of `CLAUDE.md` names Opus as the main model and the run's own implementer.
- [x] For run H the note says how medium effort was set and what shows that it took effect. If nothing can show it, the note says so plainly.
- [x] A new dated reference note under `docs/reference/` records the method, the cost per run split by main session and each sub-agent with request counts, the session time, and whether the main session handed over the programming. Its first section answers: which implementer is cheapest with Opus in front, how each run compares with Opus alone ($4.81, set-up A) and with Fable in front ($6.25, set-up E), and whether each run's work was correct.
- [x] The same correctness checks as the earlier runs were applied to each run by the judge, not by the session: the 29-request probe, the full Python suite, the validator, the record.
- [x] The note says that each set-up ran once and that the first note found 31% between two runs that should have cost the same, so only a larger difference counts.
- [x] The worktrees and the `routebench` tmux server are removed afterwards; the three branches are kept.

## Steps
- [x] Copy the method from the two earlier notes. The harness is in the session scratchpad (`run.py`, `analyze.py`, `handover.py`, `prompt-t1.txt`, `probe/`).
- [x] Build the set-up commit per run from the files on main (`.claude/agents/`, `.claude/hooks/`, `.claude/settings.json`, the "Model routing" section of `CLAUDE.md`), with the pin, the section and the implementer file changed as the run needs. The reminder hook is the fixed one that counts a script as one call (TASK-0834).
- [x] Run the three sessions, price the transcripts with the first run's `analyze.py`, apply the checks, write the note.

## Outcome

The measurement is recorded in [[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]. It ran in two rounds of three sessions, six in all, each with Opus 5.5 as the main session.

- **Round one, the routing text alone.** Only one of the three Opus main sessions handed the programming over (run F, $4.08). The other two wrote the fix themselves (G $3.06, H $2.24), so their implementers never ran.
- **Round two, one sentence added to the prompt** that tells the session to hand the fix to the `implementer`. All three did. With the implementer on Opus at high effort the run cost $2.93 (F2), on Sonnet 5.5 $2.49 (G2), on Opus at medium effort $2.93 (H2). The implementers themselves cost $1.02, $0.31 and $0.73. A 15% difference is inside the 31% that two equal runs differed by in the first benchmark, so it is not a finding.
- **The implementer's model moves the total little.** The Opus main session cost $1.71 to $3.06 in every run, which is most of each total.
- **Against the earlier set-ups.** All six runs cost less than Fable in front ($6.25, set-up E), by more than the margin. Five of the six cost less than Opus alone ($4.81, set-up A) by more than the margin. No run here repaired the seven tests that fail in a worktree, which A and E did, so part of the gap is less work.
- **Correctness.** Three of the six fixes were complete (F, G, G2). Three left one path unfixed and passed 25 of the 29 probe requests (H, F2, H2). In F2 and H2 the Opus main session had ruled that path out in its task note before it handed over, so the miss is the main session's, not the implementer's. All five earlier set-ups, A to E, passed 29 of 29.
- **The Sonnet implementer needed no repair.** In G2 the main session changed no source or test file after the implementer returned, and G2's fix was the only complete one in round two.
- **Medium effort works as a setting.** One line, `effort: medium`, in the agent file's frontmatter. All 14 requests of H2's implementer are recorded at medium on `claude-opus-5-5`.

The main session checked the figures on 2026-11-21: it priced all six transcripts again with the first run's `analyze.py` and got the same totals and the same split per sub-agent, and it counted the recorded effort per sub-agent in round two. The six branches `bench/routing-F-t1`, `G`, `H`, `F2`, `G2` and `H2` are kept; the worktrees are gone and no `routebench` tmux server runs.

**Status.** Done on 2026-11-21. The result of this task is a note, so no test is linked. The verification gate asks a person before such a task becomes `done`, and Edwin approved it on card c045fad58120 (Decision record below).

## Next Actions

Settled 2026-11-21: Edwin accepted on card c045fad58120, the task is `done` and `focus.task` is cleared. One thing is still open and it is not part of this task: card fb04d84b5625 asks Edwin what to build from the result. The hand-over below is kept as the record of the moment the session stopped.

- **What was done.** Everything in the Definition of Done and the Steps, in two rounds. The result is in the Outcome above and in the reference note.
- **What is next.** Two cards wait for Edwin in the cockpit's bar, both on this note. One asks whether this task may be marked `done` with no test linked. The other asks what to build from the result. If he approves the first, set `status: done` here and clear `focus.task` in `SNAPSHOT.yaml`. What he chooses on the second becomes its own task under [[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs|FEAT-0186]]; nothing is built before that.
- **Why the session did not set `done` itself.** Same reason as in TASK-0833: the gate's approval for a task with no linked test is a person's.
- **Approaches set aside.** A third round with more samples per set-up: it would narrow the 31% margin, but six sessions already cost about $18 at list prices and the implementer's share is too small to change the choice. Forcing the hand-over through a stronger routing text: round one's two sessions that kept the programming were not dearer than the three that handed it over.
- **Edwin's words that govern this task.** 2026-11-21: "measure it first", after asking for a setting "where either Fable is the orchestrator or Opus (and no Fable used in that case)" and whether the hand-off agent should then be "either sonnet or opus with a lower effort setting".

## Notes
The main session checks the figures before anything is reported to Edwin: it prices the transcripts again itself.

**Round two, 2026-11-21.** In round one only run F started its implementer; in G and H the Opus main session wrote the fix itself, so the Sonnet and the medium-effort implementer never ran. Round two repeats the three runs (F2, G2, H2) with one sentence added to the prompt that tells the session to hand the code change and its tests to the `implementer`. That makes the three runs differ in the implementer alone. Round one stays in the note as its own finding: with this routing text, Opus in front handed the programming over in one run of three.

Nothing in this task changes the cockpit or the template. The switch and the per-orchestrator table of sub-agent models are a later task, written once the result is known.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-11-21 (user:edwin)
> TASK-0835, the Opus-in-front measurement, is finished. May it be marked done although no test is linked?
> → Accept — option 1: Mark it done: its result is a note, so no test applies (proposed)

> [!note] Answered in the bar, asked by agent:claude — 2026-11-21 (user:edwin)
> What should be built from the Opus-in-front measurement?
> → Accept — option 1: Build the switch; with Opus in front the implementer runs on Sonnet 5.5 (proposed)

---
type: "[[task]]"
id: TASK-0833
aliases: ["TASK-0833"]
title: "The two benchmark tasks are run again on the built set-up and the result is recorded"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: "2026-11-21"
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
- [x] The same two tasks as [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]] ran again from base commit `861364c7`, with the built set-up from TASK-0830 in place of the hand-made one, under the same conditions (throwaway worktrees, `--permission-mode auto`, Code Mode on, effort high, `COCKPIT_NO_INSTRUMENT=1`).
- [x] A new dated reference note under `docs/reference/` records the method, the costs per task, which sub-agents each session started and how many requests each made, and links [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]].
- [x] The note answers two questions in its first section: does the cost stay near 1.3 times Opus alone, and did the session hand over the programming.
- [x] The same correctness checks as the first run were applied to task 1 (the 29-request probe, the full Python suite, the validator, the record).
- [x] The worktrees and any tmux server are removed afterwards; the task-1 branch is kept.

## Steps
- [x] Copy the method from the first note.
- [x] Because `861364c7` is before this feature, add the built agents, hooks, pin and `CLAUDE.md` section to each worktree as one commit before starting the session, as `216d88ca` did for the first run.
- [x] Price the transcripts with the same table as the first run, and compare with TASK-0831's worker-card split if it is built.

## Outcome

The re-run is recorded in [[REFERENCE-MODEL-ROUTING-RERUN-20261120]]. Both sessions produced correct work.

- **Cost.** Both tasks together cost 1.47 times Opus alone ($8.18 against $5.58). The first run's hand-made version cost 1.34. On the large task alone the built set-up cost 1.30 times ($6.25 against $4.81). A 10% difference between two single runs is not a finding: the first note found 31% between two runs that should have cost the same.
- **Hand-over.** Yes. On the large task Fable gave the fix to the `implementer` (Opus 5.5, 31 requests, $1.36) and the close-out to the `closer` (Sonnet 5.5, 10 requests, $0.28). It still repaired seven unrelated failing tests itself.
- **The small task got dearer.** Fable handed the reading to two `scout` sub-agents and still cost $1.44 itself. Handing over a two-minute read does not pay.
- **A defect the run exposed.** The reminder counted every call inside a script and appeared 14 times in 90 seconds. Fixed in [[TASK-0834-The-Hand-Over-Reminder-Counts-A-Script-As-One-Call|TASK-0834]].

The main session checked the figures: it priced both transcripts again with the first run's `analyze.py` and got the same $6.25 and $1.93, and it counted the reminder lines in both transcripts. The branch `bench/routing-E-t1` is kept at `29838219`; the two worktrees are gone and no `routebench` tmux server runs.

**Status.** Done on 2026-11-21. The result of this task is a note, so no test is linked. The verification gate asks a person before such a task becomes `done`, and Edwin approved it on card 1deb6243c106 (Decision record below).

## Next Actions

Settled 2026-11-21: Edwin accepted on card 1deb6243c106, the task is `done` and `focus.task` is cleared. Nothing is left in this task. The hand-over below is kept as the record of 2026-11-20, when the session stopped with this task still in focus.

- **What was done.** Everything in the Definition of Done and the Steps. The result is in the Outcome above and in [[REFERENCE-MODEL-ROUTING-RERUN-20261120]], committed as `473b959c`.
- **What is next.** Edwin answers card 1deb6243c106 in the cockpit's bar: may this task be marked `done` although no test is linked. If yes, set `status: done` here and clear `focus.task` in `SNAPSHOT.yaml`. Nothing else is left in this task. What is left in the feature is in [[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs|FEAT-0186]], "Next actions".
- **Why the session did not set `done` itself.** The verification gate (HC-003) asks a person before a task with no linked test becomes `done`, and says to approve only a docs-only item. That approval is Edwin's, so the session asked him with a card and did not answer the gate for him.
- **Approaches set aside.**
  - Linking [[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States|TST-0118]] or another test that has a command. It would pass the gate without a question, but no command checks a measurement written into a note, so the link would be false.
  - A dated waiver in the frontmatter (`QUALITY.md`, "Verification gating"). A waiver is for a test that is owed later. This task will never have one, and the validator turns an expired waiver into an error.
  - Leaving a box unticked so the close-out check stays quiet. Every box is true.
- **Edwin's words that govern this task.** From card f6fba29daa23, 2026-11-20: "Can you implement this fully including the suggested adds and the main vs sub-agent share ...". The re-run is one of the suggested adds.

## Notes
One run per set-up. The first note found a 31% difference between two runs that should have cost the same, so a difference smaller than that is not a finding, and the new note should say so.

The previous note's Maintenance line says a later measurement gets its own note; that note is not edited.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-11-21 (user:edwin)
> TASK-0833, the benchmark re-run, is finished. May it be marked done although no test is linked?
> → Accept — option 1: Mark it done: its result is a note, so no test applies (proposed)

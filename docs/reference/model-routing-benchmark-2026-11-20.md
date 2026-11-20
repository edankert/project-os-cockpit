---
type: "[[reference]]"
id: REFERENCE-MODEL-ROUTING-BENCHMARK-20261120
aliases: ["REFERENCE-MODEL-ROUTING-BENCHMARK-20261120"]
title: "Model routing benchmark: Opus alone, Fable alone, Fable with sub-agents, and Opus with a Fable advisor, on two real tasks"
status: active
owner: user:edwin
created: 2026-11-20
updated: "2026-11-20"
scope: "project"
source:
  - "Edwin 2026-11-20: 'I would like to always use Fable as the model to talk to but this is quite expensive, so I would ideally like for Fable then to push any thing that can be handled by another model (the most suitable model for the task) to that model using sub agents.'"
  - "Edwin 2026-11-20, when asked whether to build it or measure it first: 'run the four-arm benchmark first'"
  - "Eight Claude Code transcripts under ~/.claude/projects/ (folders ending routing-wt-A-t1 to routing-wt-D-t2), priced at API list prices"
related:
  - "[[FEAT-0039]]"
  - "[[FEAT-0185]]"
  - "[[ISS-0324]]"
tags: [reference, benchmark, model-routing, cost]
---

# Model routing benchmark, 2026-11-20

## Purpose

This note records one measurement: what four ways of choosing the model cost, and what they produced, on two real tasks in this repository. It exists so the decision about which model sits in front in a cockpit terminal is made from numbers. Read it before changing the model pin in `.claude/settings.json`, the sub-agent files under `.claude/agents/`, or the routing section of `CLAUDE.md`.

## The result in short

**All four set-ups produced correct work on both tasks, so the difference between them was cost.** Opus alone was the cheapest. Fable alone cost a little more than twice as much. Fable in front with sub-agents on cheaper models cost about a third more than Opus alone. Opus with Fable as an advisor cost about half more than Opus alone, and the advisor's two answers did not make the result visibly better.

| Set-up | Task 1: fix an issue end to end | Task 2: read-only status table | Both tasks | Against Opus alone |
|---|---|---|---|---|
| A. Opus 5.5 alone | $4.81, 29 min | $0.77 | $5.58 | 1.00 |
| B. Fable 5.2 alone | $9.85, 41 min | $2.35 | $12.20 | 2.19 |
| C. Fable 5.2 in front, sub-agents on Opus and Sonnet | $5.83, 29 min | $1.62 | $7.45 | 1.34 |
| D. Opus 5.5 with Fable 5.2 as advisor | $7.62, 34 min | $1.07 | $8.69 | 1.56 |

The dollar figures are API list prices applied to the tokens each session used. Edwin is on a subscription, so read them as proportions, not as a bill.

**Each set-up ran once per task.** Set-ups B and C ran task 2 with the same model and no sub-agent was started in either, and their costs still differ by 31% ($2.35 against $1.62). A difference smaller than that between two set-ups is not a finding.

## What was run

- **Where.** Eight throwaway git worktrees of this repository at commit `861364c7`, each on its own branch, each with its own copy of the Python environment. Each session was a real `claude` process in a private tmux server, started with `--permission-mode auto`, Code Mode on, effort high, and the cockpit's own instrumentation switched off (`COCKPIT_NO_INSTRUMENT=1`).
- **Task 1.** "Take ISS-0324 from triage to fixed under the project-os lifecycle, end to end: the task note, the fix, its tests, the full Python test run, close-out, and the commit." [[ISS-0324]] is a real open defect: the sidecar accepted a design verdict or an acceptance-check result sent under an agent's name.
- **Task 2.** Read-only. A table of every feature at `doing` or `review` (13 of them) with each task and its status, the count of unticked checkboxes, each linked test and its status, one sentence on what blocks it, and the validator's error count.
- **Set-up C.** Three sub-agent files were added in its worktrees: `implementer` pinned to Opus 5.5, `closer` (close-out bookkeeping) pinned to Sonnet 5.5, and `scout` (bulk reading) pinned to Sonnet 5.5. The routing section of `CLAUDE.md` was replaced by one telling the Fable main session to hand any run of more than about ten tool calls to one of them, and to do small things itself.
- **Set-up D.** The session was started with `--settings '{"advisorModel":"fable"}'`. The advisor is Claude Code's built-in way for the main model to ask a second model for advice mid-task.

## What each set-up produced

### Task 2

All four tables were right. Each listed all 13 features with the correct status, the correct status for every task, the correct unticked-box count (6, 8 and 1 on the three features that have any), the linked tests with their statuses, and 0 validator errors. This was checked against a script that reads the same facts from the notes. No set-up started a sub-agent or consulted the advisor on this task; each finished in about two and a half minutes.

### Task 1

All four fixes work. Each was checked four ways, by the judge and not by the session itself:

- **A common probe of 29 requests** against a running sidecar. It sends verdicts under `agent:claude`, `agent:principal`, upper-case and padded variants, a delegate that names its charter, an unsigned write that names nobody, and a write signed with the shell's secret. All four fixes passed all 29. On the unfixed code 16 of the 29 fail.
- **The full Python suite, run again in each worktree.** A: 2755 passed. B: 2760 passed. C: 2749 passed. D: 2753 passed. No failures in any. The counts differ because each set-up wrote a different number of new tests.
- **The validator**, on the working tree and with `--as-committed`: OK in all four.
- **The record.** Each set-up wrote a task note, a change note and a dated line in the capability register, set the issue to `fixed`, left a clean tree and pushed nothing.

The four fixes are nearly the same code: one function that refuses a name starting `agent:` unless it carries a charter, called from the decision write, the ledger verdict write and the older check-note write, and reused by the acceptance run. All four also read Edwin's later decision "Record who, refuse nothing" (2026-10-29) the same way and kept accepting the plain name `agent`.

They differ in three places:

- **A answers 403 where the others answer 400**, and it changed the acceptance run's existing refusal from 400 to 403 to match. Nobody asked for that change. Its report says so.
- **B also refuses a "needs re-run" mark sent under an agent's name.** The other three let it through, and C says why: it names a change, not a tester, and agents record one at close-out. This is a judgment only Edwin can settle.
- **B wrote the most tests (28) and ran the full suite three times.** That is a large part of why it took 41 minutes.

### Things every set-up found on its own

- **Seven tests fail in a worktree session.** Six external-hook tests fail when `COCKPIT_NO_INSTRUMENT` is set in the shell that runs the suite, because the hook they start inherits it and switches itself off. One project-id test fails in any checkout whose folder is not named `project-os-cockpit`. All four set-ups fixed these in separate commits. They are real defects in the test suite on `main`, not artefacts of the fix.
- **The verification hook refuses a write of the whole `SNAPSHOT.yaml`.** A and D both hit it and worked around it with small edits. A traced it to `verification-gate.py` line 106, which links every test ID in the written file to every finished item, and filed an issue on its branch. Not verified here.

## How the sub-agents and the advisor were used

- **C delegated once.** Fable wrote the fix and the tests itself in 30 requests, then handed the close-out to the `closer` sub-agent on Sonnet, which made 12 requests for $0.38. Fable then read what came back and corrected the commit messages. It did not use `implementer` or `scout`. So the instruction to delegate long runs moved the bookkeeping off Fable and left the programming on it.
- **D consulted the advisor twice**: once at the start and once before finishing. The two consultations cost $3.25, which is 43% of that run. Each one sent the whole conversation to Fable at the full input price (74,000 and 210,000 tokens), because the advisor does not share the main session's cache. The advice itself is encrypted in the transcript, so what it said cannot be read. D's result is not better than A's by any check above.

## Why Fable cost double here, when the earlier estimate said 43% more

The estimate made earlier the same day re-priced six weeks of this repository's Opus sessions at Fable's prices and got +43%. That figure holds for long sessions, where most of the cost is re-reading the conversation from cache, and a cache read costs the same on both models. These benchmark sessions were short and new. In B's task 1, writing to the cache was 53% of the cost and output was 31%, and both are priced at double on Fable. Fable also wrote 37% more output and 50% more to the cache than Opus did for the same job. Both figures are right for what they measured: about +43% for a long working session, about double for a short fresh one.

## What this does not show

- **It does not show where Fable is better.** Both tasks were well specified and within Opus's reach, so quality could not separate the set-ups. The benchmark says nothing about scoping an ambiguous request, design judgment or a long conversation, which is what Edwin wants Fable in front for.
- **One run per set-up.** See the 31% difference above.
- **Sessions in a worktree with the cockpit's instrumentation off** are not exactly a cockpit terminal session.

## Recommendation

1. **If Fable is to be the model Edwin talks to, use set-up C, not plain Fable.** On this measurement it cost a third more than Opus alone, where plain Fable cost more than double, with the same quality. The saving came from one delegation, of the close-out.
2. **Do not adopt the advisor for work like this.** It added 56% and changed nothing that could be measured.
3. **Opus alone remains the cheapest way to get this kind of work done correctly.** Choosing C over it is paying about a third more for having Fable do the talking, the scoping and the judging.
4. **Not measured, and the next thing worth measuring:** whether C gets cheaper still when the programming is delegated as well, and whether quality holds. In this run Fable chose to keep it.

## What is kept

- The four task-1 branches are kept in this repository: `bench/routing-A-t1` (`de7a75f3`), `bench/routing-B-t1` (`06f872dd`), `bench/routing-C-t1` (`44c97ebf`) and `bench/routing-D-t1` (`ab7f754d`). Each holds a working fix for ISS-0324 and the seven test repairs. None is merged; ISS-0324 on `main` is still at `triage`. `bench/routing-C-t1` also carries the benchmark's own sub-agent files and `CLAUDE.md` change in its first commit, which would not be wanted on `main` as they are.
- The worktrees, the task-2 branches and the tmux server were removed after the run.

## Maintenance

This is a record of one measurement and is not updated. A later measurement gets its own dated note that links back here.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-11-20 (user:edwin)
> Which model set-up should the cockpit terminals and project-os use?
> → Accept — option 1: Build set-up C: Fable in front, with the closer, implementer and scout sub-agents on cheaper models, upstream in project-os, and make Fable the model in cockpit terminals (proposed); Can you implement this fully including the suggested adds and the main vs sub-agent share ...

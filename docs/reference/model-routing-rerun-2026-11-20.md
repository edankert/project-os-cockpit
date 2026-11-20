---
type: "[[reference]]"
id: REFERENCE-MODEL-ROUTING-RERUN-20261120
aliases: ["REFERENCE-MODEL-ROUTING-RERUN-20261120"]
title: "Model routing benchmark, re-run: the two tasks on the built Fable-in-front set-up"
status: active
owner: user:edwin
created: 2026-11-20
updated: "2026-11-20"
scope: "project"
source:
  - "TASK-0833: run the two benchmark tasks again on the set-up built by TASK-0830 (commit bf86e088 on main)"
  - "Two Claude Code transcripts under ~/.claude/projects/ (folders ending routing-wt-E-t1 and routing-wt-E-t2), priced at API list prices with the first run's analyze.py"
related:
  - "[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]"
  - "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
  - "[[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up]]"
  - "[[ISS-0324]]"
tags: [reference, benchmark, model-routing, cost]
---

# Model routing benchmark, re-run on the built set-up, 2026-11-20

## The two answers

**The cost did not stay at 1.3 times Opus alone overall: the two tasks together cost 1.47 times, against 1.34 in the first run.** On the large task the built set-up cost 1.30 times Opus alone ($6.25 against $4.81). On the small read-only task it cost 2.51 times ($1.93 against $0.77). The first run's hand-made version cost $7.45 for both tasks and this run cost $8.18, which is 10% more.

**A 10% difference is not a finding.** Each set-up ran once per task. In the first run, two sessions that should have cost the same differed by 31% ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]], "The result in short"). Any difference smaller than that, including this one, can be chance.

**Yes, the session now hands over the programming.** On the large task, Fable wrote the task note and then gave the fix to the `implementer` sub-agent on Opus 5.5. The implementer wrote the code change and its 19 new tests in 31 requests for $1.36. Fable then handed the close-out to the `closer` sub-agent on Sonnet 5.5 (10 requests, $0.28). In the first run Fable wrote the fix itself and handed over only the close-out.

**Fable still did part of the programming itself.** After the implementer finished, the full test run showed seven tests that fail in any worktree session (the first note describes them). Fable repaired those three test files itself, wrote their task note, and ran the full suite twice. So the hand-over covered the requested fix, not all the code in the commits.

**The main Fable session cost less, and the sub-agents cost more, than in the first run.** On the large task the main session made 22 requests for $4.62, against 30 requests for $5.45 in the first run. The sub-agents cost $1.64 together, against $0.38.

## Cost per task

The dollar figures are API list prices applied to the tokens each session used, exactly as in the first note. Edwin is on a subscription, so read them as proportions, not as a bill. "Against Opus alone" divides by the first run's Opus-alone figure for the same task (set-up A: $4.81 for task 1, $0.77 for task 2, $5.58 for both).

| Task | Part | Model | Requests | Cost |
|---|---|---|---|---|
| Task 1: fix ISS-0324 end to end | main session | Fable 5.2 | 22 | $4.62 |
| | `implementer` | Opus 5.5 | 31 | $1.36 |
| | `closer` | Sonnet 5.5 | 10 | $0.28 |
| | **total** | | | **$6.25** |
| Task 2: read-only status table | main session | Fable 5.2 | 8 | $1.44 |
| | `scout`, group 1 | Sonnet 5.5 | 6 | $0.21 |
| | `scout`, group 2 | Sonnet 5.5 | 6 | $0.28 |
| | **total** | | | **$1.93** |

| Set-up | Task 1 | Task 2 | Both tasks | Against Opus alone |
|---|---|---|---|---|
| A. Opus 5.5 alone (first run) | $4.81 | $0.77 | $5.58 | 1.00 |
| C. Fable in front, hand-made set-up (first run) | $5.83 (1.21) | $1.62 (2.10) | $7.45 | 1.34 |
| E. Fable in front, built set-up (this run) | $6.25 (1.30) | $1.93 (2.51) | $8.18 | 1.47 |

Task 1 took 34.5 minutes of session time, against 29 minutes for both A and C. Task 2 took 2 minutes, about as long as in the first run.

**On the small task, handing over did not save money.** Fable split the reading between two `scout` sub-agents, where the first run's Fable session did it alone. The main session still cost $1.44, close to the $1.62 the whole first-run session cost, and the two scouts added $0.49 on top.

## How the hand-over went

- **Task 1, which sub-agents.** One `implementer` (Opus 5.5, 31 requests) and one `closer` (Sonnet 5.5, 10 requests). No `scout`.
- **Task 2, which sub-agents.** Two `scout` sub-agents (Sonnet 5.5, 6 requests each), each asked for one sentence per feature on what still blocks it. Fable had already counted the tasks, boxes and statuses itself.
- **Tool calls before the first hand-over.** In Code Mode a session's tool call is usually a script, and the script makes further calls inside it. On task 1 the main session ran 17 scripts, holding 63 calls between them, before it started the implementer. On task 2 it ran 5 scripts holding 133 calls before it started the scouts. In the first run's task 1, Fable ran 45 scripts holding 138 calls before its only hand-over, to the closer.
- **The reminder line appeared, and early.** The main transcript of task 1 contains the line "this turn has made N tool calls" at 15, 45 and 75 calls, all before the hand-over, and again at 105, 135 and 165. The first came 12 seconds into the session. The hook counts the calls made inside a script, so one script that reads many files reaches 15 within seconds. On task 2 the line appeared 14 times in about 90 seconds, four of them within 2.3 seconds. This was changed after the run: the hook now counts a script as one call ([[TASK-0834-The-Hand-Over-Reminder-Counts-A-Script-As-One-Call|TASK-0834]]).
- **What caused the hand-over cannot be separated.** The per-prompt line ("route: hand over long runs"), the routing section of `CLAUDE.md` and the reminder were all present from the start. At 2.5 minutes the session wrote "Scoping is done; I'm writing the task note for ISS-0324 now, then handing the code to the implementer."
- **The model-pin hook refused nothing.** No hand-over passed a `model`, so the hook had nothing to refuse.
- **Fable waited while the implementer worked.** The implementer ran in the background for 12 minutes, and the main session made no requests between handing over and the implementer finishing.

## Whether the work was right

### Task 2

The table was right. It listed all 13 features at `doing` or `review` with the correct status, every task with its correct status, the correct unticked-box counts (6, 8 and 1 on the three features that have any), and 0 validator errors. It reported that no feature has a `tests:` field and showed each acceptance check with its correct status instead. This was checked against the first run's script that reads the same facts from the notes (`truth.py`), and every acceptance status was looked up by hand. The session changed no files.

### Task 1

The fix works. It was checked the same four ways as in the first run, by the judge and not by the session:

- **The common probe of 29 requests** against a running sidecar: 29 passed.
- **The full Python suite, run again in the worktree** with the first run's command: "2752 passed, 21 skipped in 423.26s", exit 0. The session's own run in its shell reported 2739 passed and 34 skipped; the total of 2773 is the same, and the difference is which tests the shell lets run. The first run's counts were 2749 to 2760.
- **The validator:** `validate-docs: OK` on the working tree, and `--as-committed` reported "HEAD passes the full CI step set".
- **The record.** The session wrote task note TASK-0825 for the fix, test note TST-0116, a change note, and a dated line in the capability register. It set ISS-0324 to `fixed` and TASK-0825 to `done`. It filed the seven test repairs as TASK-0826 under FEAT-0027 and committed them separately. It left a clean tree and pushed nothing. These note numbers are the branch's own, allocated from base commit `861364c7`. On main the same numbers name other notes; TST-0116 on main is the acceptance check of FEAT-0186.

The fix is the same kind as the first run's four. One helper refuses a name starting `agent:` unless it carries a charter, and the decision write, both check writes and the acceptance run all call it. It kept accepting the plain name `agent`, as all four first-run fixes did, and gave the same reason: Edwin's 2026-10-29 decision "Record who, refuse nothing".

It differs from the first run in three places:

- **It answers 400,** like B, C and D.
- **It also refuses a "needs re-run" mark sent under an agent's name.** Only B did that in the first run. This is still Edwin's call.
- **A check answered in the bar now comes back as 409** with the refusal message, because the shared write function refuses too. The probe does not cover this path.

**The two commits carry no `Co-Authored-By` line.** The first run's set-up C commits carry one, because Fable corrected the closer's messages there. This time it did not. The messages are otherwise correct and name the right IDs.

## What differed from the first run's method

- **The set-up.** Each worktree got the files of commit `bf86e088` (the commit that built this set-up on main) as one commit on top of base commit `861364c7`, in place of the first run's hand-made commit `216d88ca`. That includes `.claude/settings.json`, which now pins Fable, so the start screen no longer warned that the session ran a different model from the pin. `generate-adapters.py --check` reported all 76 generated files current, and the pre-commit hook accepted both commits.
- **The same harness.** `run.py`, `analyze.py`, the prompts and the probe were reused unchanged. Claude Code was version 2.1.329 in both runs. Only the task-1 worktree got a copy of the Python environment, as in the first run.
- **One script was added.** `analyze.py` lists hand-overs only when the Agent call is a direct tool call. Under Code Mode the call is made inside a script, so its list came back empty. A new `handover.py` reads the calls made inside scripts and counts calls before the first hand-over, the reminder lines and any pin refusal. The costs come from `analyze.py` alone.

## What this does not show

- **One run per task.** See the 31% difference above.
- **It does not show where Fable is better.** As in the first run, both tasks were well specified, so quality could not separate the set-ups.
- **It does not show which mechanism made the session hand over.** All three were on together.
- **Sessions in a worktree with the cockpit's instrumentation off** are not exactly a cockpit terminal session.

## What is kept

- The task-1 branch `bench/routing-E-t1` (head `29838219`) is kept in this repository. It holds a working fix for ISS-0324 (commit `9273d420`), the seven test repairs (`29838219`) and, in its first commit `28c64f81`, the set-up files from `bf86e088`. It is not merged.
- The two worktrees and the task-2 branch were removed. The private tmux server had already stopped when the harness closed its last session.
- The harness and this run's output (`out-E-t1.json`, `out-E-t2.json`, `status-E-*.txt`, `final-E-*.txt`, `suite-E.txt`, `handover.py`) are in the session scratchpad, beside the first run's files, and are not kept.

## Maintenance

This is a record of one measurement and is not updated. A later measurement gets its own dated note that links back here and to [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]].

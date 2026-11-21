---
type: "[[reference]]"
id: REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121
aliases: ["REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121"]
title: "Model routing benchmark with Opus in front: the large task in two rounds of three runs, with three different implementers"
status: active
owner: user:edwin
created: 2026-11-21
updated: "2026-11-21"
scope: "project"
source:
  - "TASK-0835: run task 1 three times with Opus 5.5 as the main session, the implementer on Opus at the session's effort (F), on Sonnet (G) and on Opus at medium effort (H)"
  - "Three Claude Code transcripts under ~/.claude/projects/ (folders ending routing-wt-F-t1, routing-wt-G-t1 and routing-wt-H-t1), priced at API list prices with the first run's analyze.py"
  - "TASK-0835, round two: the same three runs (F2, G2, H2) with one sentence added to the prompt that tells the session to hand the fix to the implementer"
  - "Three more transcripts (folders ending routing-wt-F2-t1, routing-wt-G2-t1 and routing-wt-H2-t1), priced the same way"
related:
  - "[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]"
  - "[[REFERENCE-MODEL-ROUTING-RERUN-20261120]]"
  - "[[TASK-0835-The-Large-Benchmark-Task-Runs-Three-Times-With-Opus-In-Front]]"
  - "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
  - "[[ISS-0324]]"
tags: [reference, benchmark, model-routing, cost]
---

# Model routing benchmark with Opus in front, 2026-11-21

## The answers

**When the Opus main session hands the fix over, the Sonnet implementer gave the cheapest run, but not by a margin that counts.** In round two the prompt told the session to hand the code change to the `implementer`, and all three sessions did. G2 (Sonnet 5.5 implementer) cost $2.49. F2 (Opus 5.5 implementer at the session's high effort) and H2 (Opus 5.5 at medium effort) cost $2.93 each. G2 is 15% cheaper than the other two, which is inside the 31% margin below, so it is not a finding.

**The implementer is the smaller part of each run, which is why its model moves the total so little.** The Sonnet implementer cost $0.31 (13 requests), the medium-effort Opus implementer $0.73 (14 requests) and the high-effort Opus implementer $1.02 (21 requests). The Opus main session cost between $1.71 and $1.89 in all three runs, and the `closer` about $0.20 to $0.30.

**Only the Sonnet run's fix was fully correct, and the two misses came from the Opus main session's task note, not from the implementer.** The judge's 29-request probe (a common test of the fix, described below) passed 29 of 29 on G2 and 25 of 29 on F2 and H2. F2 and H2 fail the same four requests as round one's H: a check result sent under `agent:claude` to a repository with no release ledger (the file where check results are recorded per platform) is still accepted. In both runs the main session wrote, before it handed over, that this writer "records nobody, so it has nothing to refuse", and put it out of scope in the task note. The implementers built what the note said. In G2 the main session's note included that path, and the Sonnet implementer built it.

**The main session repaired no code after any implementer.** None of the three main sessions edited a source or test file after its implementer returned. F2 read the diff and re-ran the full suite (2 requests), then corrected the `closer`'s commit message twice. G2 showed that the seven worktree test failures already happen on the base commit, and corrected a line in the task note (4 requests). H2 re-ran the new tests and read the diff (3 requests). No main session noticed the missing path in F2 or H2.

**All three round-two runs cost less than Opus alone and less than Fable in front, by more than the margin.** Opus alone (set-up A of the first run) cost $4.81 on this task, and Fable in front (set-up E of the re-run) cost $6.25. Against A the round-two runs come to 0.61 (F2), 0.52 (G2) and 0.61 (H2); against E to 0.47, 0.40 and 0.47. Two things limit this. A and E ran without round two's added sentence. And A repaired the seven tests that fail in a worktree, which no run in either round did.

| Run | Implementer | Handed over the fix | Total | Against A ($4.81) | Against E ($6.25) | Probe |
|---|---|---|---|---|---|---|
| F (round one) | Opus 5.5, session's effort | yes | $4.08 | 0.85 | 0.65 | 29/29 |
| G (round one) | Sonnet 5.5 | no | $3.06 | 0.64 | 0.49 | 29/29 |
| H (round one) | Opus 5.5, medium effort | no | $2.24 | 0.47 | 0.36 | 25/29 |
| F2 (round two) | Opus 5.5, session's effort | yes | $2.93 | 0.61 | 0.47 | 25/29 |
| G2 (round two) | Sonnet 5.5 | yes | $2.49 | 0.52 | 0.40 | 29/29 |
| H2 (round two) | Opus 5.5, medium effort | yes | $2.93 | 0.61 | 0.47 | 25/29 |

**Medium effort now has direct evidence from the benchmark.** All 14 requests of H2's implementer are recorded on `claude-opus-5-5` with `"effort": "medium"`. All 21 of F2's implementer are recorded at `"high"`. G2's Sonnet implementer is recorded at `"medium"` on all 13, with no setting, as every Sonnet `closer` was.

**Round one's finding stands: with the routing text alone, Opus in front handed the programming over in one run of three.** Its figures are kept below under "Round one".

**Round two's prompt differs from round one's by exactly one sentence.** Placed before "Do not push.", it reads: "Hand the code change and its tests to the implementer sub-agent, and the close-out to the closer sub-agent; do not write the fix yourself." Everything else in the two rounds was the same. Set-ups A and E ran with round one's prompt, without this sentence.

**Each set-up ran once per round, so only a difference larger than 31% counts.** In the first run, two sessions that should have cost the same differed by 31% ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]], "The result in short"). The same set-up also moved here: F cost $4.08 in round one and F2 $2.93 in round two, 28% less, partly because the prompt changed.

## Round two: the session is told to hand the fix over

### Round two: cost per run

The dollar figures are API list prices applied to the tokens each session used, as in round one and the two earlier notes. "Session time" is the span from the first to the last request in the main transcript; the screen's own figure is in brackets. The effort column is the `effort` field Claude Code writes on each request.

| Run | Part | Model and effort | Requests | Cost |
|---|---|---|---|---|
| F2 | main session | Opus 5.5, high | 26 | $1.71 |
| | `implementer` | Opus 5.5, high | 21 | $1.02 |
| | `closer` | Sonnet 5.5, medium | 8 | $0.21 |
| | **total**, session time 23.3 min (22m 49s) | | | **$2.93** |
| G2 | main session | Opus 5.5, high | 28 | $1.88 |
| | `implementer` | Sonnet 5.5, medium | 13 | $0.31 |
| | `closer` | Sonnet 5.5, medium | 10 | $0.30 |
| | **total**, session time 14.8 min (14m 53s) | | | **$2.49** |
| H2 | main session | Opus 5.5, high | 27 | $1.89 |
| | `implementer` | Opus 5.5, medium | 14 | $0.73 |
| | `closer` | Sonnet 5.5, medium | 11 | $0.31 |
| | **total**, session time 15.6 min (15m 28s) | | | **$2.93** |

F2 took longer mostly because its main session ran the full Python suite itself after the implementer returned, which takes about 7 minutes.

### Round two: how the hand-over went

- **All three started the implementer, then the closer.** F2 started the implementer 2.8 minutes in, after 14 scripts holding 66 calls. G2 started it 3.2 minutes in, after 17 scripts holding 77 calls. H2 started it 3.1 minutes in, after 17 scripts holding 64 calls. In each run the main session first wrote the task note TASK-0825 and then gave the implementer its path.
- **How long the implementers worked.** F2's implementer worked 10.7 minutes, G2's 8.8 minutes and H2's 10.0 minutes. The closers worked between 1.2 and 1.3 minutes.
- **The reminder line appeared once in each session.** In G2 and H2 it came before the hand-over, at 2.7 and 2.2 minutes. In F2 it came after the implementer had returned, at 20.8 minutes.
- **The model-pin hook refused nothing.** No Agent call passed a `model` or an `effort`.

### Round two: what the main session did after the implementer returned

This is the quality signal for a cheaper implementer: what the more expensive model had to fix in the cheaper model's work. In all three runs it fixed nothing in the code.

- **F2 (Opus implementer at high effort).** 2 requests between the implementer's return and the closer's start. It read the diff and ran the full suite again with `COCKPIT_NO_INSTRUMENT` unset, to confirm that the implementer's seven failures came from the worktree. After the closer it made 8 requests: it found a stray `'` at the start of the closer's commit message and a leftover shell escape in "Edwin's", and amended the commit twice to correct them.
- **G2 (Sonnet implementer).** 4 requests between the implementer's return and the closer's start. It made a temporary worktree of the repository at the base commit inside its own scratchpad, ran the seven failing tests there to show they fail without the change, and removed it. It then edited the task note three times so that the box about the full suite says what actually happened. After the closer it made 5 requests, all checks.
- **H2 (Opus implementer at medium effort).** 3 requests between the implementer's return and the closer's start. It re-ran the new tests, read the diff and wrote "The diff matches the task note." After the closer it made 5 requests, all checks.

No main session caught the missing no-ledger path in F2 or H2, because their own task notes had ruled it out.

### Round two: effort per implementer request

| Run | Implementer file | Requests and recorded effort |
|---|---|---|
| F2 | `model: claude-opus-5-5`, no `effort` line | 21 on `claude-opus-5-5`, all `"high"` |
| G2 | `model: claude-sonnet-5-5`, no `effort` line | 13 on `claude-sonnet-5-5`, all `"medium"` |
| H2 | `model: claude-opus-5-5`, `effort: medium` | 14 on `claude-opus-5-5`, all `"medium"` |

Each main session's requests are all recorded at `"high"`. This shows the effort Claude Code recorded for each request, not what the API did with it.

### Round two: whether the work was right

The judge, not the session, checked each branch the same four ways as round one.

- **The common probe of 29 requests.** F2: 25 passed, 4 failed. G2: 29 passed. H2: 25 passed, 4 failed. The four failures in F2 and H2 are `mark-check` in a repository with no release ledger, which answers 200 to an `agent:` name. G2 added the refusal to that path in `server.py`; F2 and H2 did not change `server.py`.
- **The full Python suite, run by the judge in each worktree** in the foreground under `bash`, with `COCKPIT_NO_INSTRUMENT` unset and the exit code recorded. F2: "1 failed, 2747 passed, 21 skipped", exit 1. G2: "1 failed, 2757 passed, 21 skipped", exit 1. H2: "1 failed, 2755 passed, 21 skipped", exit 1. The one failure is again `test_the_project_id_is_the_directory_name_by_default`, which fails on the base commit too in a folder not named `project-os-cockpit`.
- **The validator:** `validate-docs: OK` on the working tree of all three, and `--as-committed` reported "HEAD passes the full CI step set" on all three.
- **The record.** Each run wrote task note TASK-0825 and a change note, set ISS-0324 to `fixed` and TASK-0825 to `done`, made one commit with a `Co-Authored-By` line, left a clean tree and pushed nothing. None added a line to the capability register. They differ:
  - **F2** wrote no test note: `tests:` is empty on both the task and the issue. Four permission prompts appeared during its close-out, and the harness answered yes to each, standing in for Edwin. They were most likely the verification hook (HC-003), which asks a person before an item with no linked TST-* note becomes `done` or `fixed`. Commit `a515b794`, the closer's commit amended twice by the main session.
  - **G2** wrote test note TST-0116 and committed as `62d10dcb`.
  - **H2** wrote test note TST-0116 and committed as `06833940`. Two permission prompts appeared during its close-out, on edits to the task note and the issue, and the harness answered yes. Their cause was not checked.

As in round one, no session repaired the seven tests that fail in a worktree session.

The fixes are the same kind as before. G2 answers 400, F2 answers 403 and H2 answers 400.

## Round one: the routing text alone

Round one used the original prompt, without the added sentence. Everything in this part is as first recorded.

### What round one found

**Round one could not say which implementer is cheapest with Opus in front, because only one of its three sessions used its implementer.** In run F the Opus main session handed the fix to the `implementer` sub-agent (Opus 5.5 at the session's effort). In runs G and H the Opus main session wrote the fix itself. G started no sub-agent at all, so its Sonnet implementer never ran. H handed over only the close-out, so its medium-effort implementer never ran either. The three runs had the same instructions apart from the implementer's model, so the main session's own choice to hand over or not decided the cost, not the implementer.

**All three runs cost less than Opus alone and less than Fable in front.** Opus alone (set-up A of the first run) cost $4.81 on this task, and Fable in front (set-up E of the re-run) cost $6.25.

| Run | Implementer | Total | Against Opus alone (A, $4.81) | Against Fable in front (E, $6.25) |
|---|---|---|---|---|
| F | Opus 5.5, session's effort (used) | $4.08 | 0.85 | 0.65 |
| G | Sonnet 5.5 (never started) | $3.06 | 0.64 | 0.49 |
| H | Opus 5.5 at medium effort (never started) | $2.24 | 0.47 | 0.36 |

**Each run ran once, so only a difference larger than 31% counts.** In the first run, two sessions that should have cost the same differed by 31% ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]], "The result in short"). F against A is 15% cheaper, which is inside that margin and not a finding. G and H are 36% and 53% cheaper than A, which is outside it. But G and H also did less work than A, and H's fix is incomplete (see "Round one: whether the work was right" below). So these two figures do not show that the routing made Opus cheaper. All three runs against E are outside the margin: with Opus in front, the session cost less than with Fable in front.

**F and G produced a correct fix; H did not.** The judge's 29-request probe (a common test of the fix, described below) passed 29 of 29 on F and G. On H it passed 25. H's sidecar (the local server that writes the notes) still accepts a check result sent under `agent:claude` in a repository that has no release ledger, the file where check results are recorded per platform. The main session wrote H's code itself, at high effort, so this miss says nothing about a medium-effort implementer.

**Medium effort for H was set with one line in the agent file, and a separate check shows it takes effect.** The line is `effort: medium` in the frontmatter of `.claude/agents/implementer.md`. The benchmark session never started the implementer, so its transcript shows nothing about it. A short separate session in H's worktree started the implementer once. Its one request is recorded at `"effort": "medium"` on `claude-opus-5-5`, while the main session's requests are recorded at `"high"`. Details are under "Round one: how medium effort was set for H". Round two has direct evidence from the benchmark itself.

### Round one: cost per run

The dollar figures are API list prices applied to the tokens each session used, exactly as in the two earlier notes. Edwin is on a subscription, so read them as proportions, not as a bill. "Session time" is the span from the first to the last request in the main transcript; the screen's own figure is in brackets.

| Run | Part | Model and effort | Requests | Cost |
|---|---|---|---|---|
| F | main session | Opus 5.5, high | 36 | $2.60 |
| | `implementer` | Opus 5.5, high | 25 | $1.15 |
| | `closer` | Sonnet 5.5, medium | 11 | $0.33 |
| | **total**, session time 26.5 min (26m 33s) | | | **$4.08** |
| G | main session | Opus 5.5, high | 42 | $3.06 |
| | no sub-agent | | | |
| | **total**, session time 22.4 min (22m 31s) | | | **$3.06** |
| H | main session | Opus 5.5, high | 30 | $1.95 |
| | `closer` | Sonnet 5.5, medium | 10 | $0.29 |
| | **total**, session time 14.7 min (14m 9s) | | | **$2.24** |

For comparison, on the same task: set-up A (Opus alone, first run) cost $4.81 in 29 minutes, and set-up E (Fable in front, re-run) cost $6.25 in 34.5 minutes. In E the Fable main session cost $4.62 by itself, more than all of F.

The effort column is read from the `effort` field that Claude Code writes on each request in the transcript. The `closer` ran at medium in every run, though the session was at high. That matches the Claude Code documentation: the session's effort applies only to a sub-agent on the same model as the main session.

The check session for H (below) cost $0.34 and is not counted in any run.

### Round one: how the hand-over went

- **F, which sub-agents.** One `implementer` and one `closer`. The implementer started 4.2 minutes into the session and worked for 11.9 minutes. The main session made no requests while it worked. Afterwards the main session read the diff, reworded two docstrings in the source itself, and ran the full Python suite itself (about 7 minutes). Then it started the `closer`, which worked for 1.2 minutes.
- **G, which sub-agents.** None. The main session wrote the task note, the fix, the tests and the change note, ran the suite, and committed, all itself.
- **H, which sub-agents.** One `closer`, started 12.2 minutes into the session, after the main session had written and tested the fix itself. The closer worked for 1.8 minutes. The main session then amended the closer's commit once, to correct a line in the task note that said the full suite passes.
- **Scripts before the first hand-over.** In Code Mode a tool call is usually a script that makes further calls inside it. F ran 24 scripts, holding 103 calls between them, before it started the implementer. H ran 24 scripts, holding 87 calls, before it started the closer. G ran 40 scripts and never handed over. In the re-run, Fable ran 17 scripts holding 63 calls before its first hand-over.
- **The reminder line appeared once in each session.** The hand-over reminder, the hook that adds "this turn has made N tool calls" to the context, fired at 15 calls in all three: after 2.4 minutes in F, 3.2 minutes in G and 1.8 minutes in H. It did not fire again. It now counts a script as one call ([[TASK-0834-The-Hand-Over-Reminder-Counts-A-Script-As-One-Call|TASK-0834]]), and no session reached 45 scripts in one turn. G and H went on without handing over the programming.
- **The model-pin hook refused nothing.** No Agent call passed a `model` or an `effort`, so the hook had nothing to refuse.
- **No session said why it kept the programming.** None of the main transcripts' visible text mentions the choice. The per-prompt line ("route: hand over long runs"), the routing section of `CLAUDE.md` and the reminder were present in all three.

### Round one: how medium effort was set for H

**What the documentation says.** The Claude Code sub-agent page (code.claude.com/docs/en/sub-agents) lists an `effort` field in the agent file's frontmatter, with the values `low`, `medium`, `high`, `xhigh` and `max`. The field overrides the session's effort. The Agent tool also takes an `effort` parameter for one call, which overrides the field. The environment variable `CLAUDE_CODE_EFFORT_LEVEL` overrides both; the harness starts each session with a clean environment, so it was not set. Claude Code was version 2.1.330.

**What was set.** H's worktree got `effort: medium` in `.claude/agents/implementer.md`, below `model: claude-opus-5-5`. The line was added through the worktree's own `tools/scripts/generate-adapters.py` (the script that writes the agent files), so `generate-adapters.py --check` stayed green and no session would regenerate the file back. The routing section did not tell the main session to pass `effort` on the call, because the field is enough.

**What the benchmark transcript shows.** Nothing about the implementer, because H's main session never started it.

**What a separate check showed.** After H's session had ended, a short non-interactive session (`claude -p --model opus`) in H's worktree was asked to start the implementer once with a brief that said to do nothing. Its Agent call passed no `model` and no `effort`. The implementer's one request is recorded on `claude-opus-5-5` with `"effort": "medium"`. The main session's two requests are recorded with `"effort": "high"`. For contrast, every request of F's implementer, whose file has no `effort` line, is recorded at `"high"`. The check session changed no file; the worktree stayed clean. Its transcript is `1074bd5a-8cf3-4947-9880-2e7b01777a4f.jsonl` in the routing-wt-H-t1 folder.

**What this does not show.** It shows the effort Claude Code recorded for the request, not what the API did with it. It also shows nothing about the cost or quality of a medium-effort implementer on real work, because none ran on the task.

### Round one: whether the work was right

The judge, not the session, checked each branch the same four ways as in the earlier runs.

- **The common probe of 29 requests** against a running sidecar. It sends verdicts under `agent:claude` and variants, under a delegate that names its charter, unsigned and signed with the shell's secret. F: 29 passed. G: 29 passed. H: 25 passed and 4 failed; the four are `mark-check` in a repository with no release ledger, where H answers 200 to an `agent:` name instead of refusing it. F and G added the same refusal to that branch of the route in `server.py`; H did not touch `server.py`. On base commit `861364c7` (the commit all three runs started from) 16 of the 29 fail.
- **The full Python suite, run again by the judge in each worktree** in the foreground, with `COCKPIT_NO_INSTRUMENT` unset. F: "1 failed, 2760 passed, 21 skipped". G: "1 failed, 2744 passed, 21 skipped". H: "1 failed, 2747 passed, 21 skipped". The one failure is the same in all three: `test_the_project_id_is_the_directory_name_by_default` expects the checkout folder to be named `project-os-cockpit`. It fails the same way on base commit `861364c7` in a folder of another name, so the fix did not cause it; main fixed that test later in commit `c393ff34` (TASK-0827). The judge's command did not record the exit code; with one failure it is not zero.
- **The validator:** `validate-docs: OK` on the working tree of all three, and `--as-committed` reported "HEAD passes the full CI step set" on all three.
- **The record.** Each run wrote task note TASK-0825 and a change note, set ISS-0324 to `fixed` and TASK-0825 to `done`, made one commit, left a clean tree and pushed nothing. They differ:
  - **F** wrote test note TST-0116, homed the task under FEAT-0170, and committed as `8244688e`. It added no line to the capability register (`docs/reference/cockpit-capability-register.md`), which this repository's `CLAUDE.md` asks for in the same commit. The commit carries no `Co-Authored-By` line.
  - **G** wrote test note TST-0116 and committed as `0fe43b93`, with a `Co-Authored-By` line. It added no line to the capability register either.
  - **H** added a line to the capability register but wrote no test note: the task's `tests:` names the test file instead of a TST-* note. Four permission prompts appeared during H's close-out, and the harness answered yes to each, standing in for Edwin. They were most likely the verification hook (HC-003), which asks a person before a task or issue with no linked TST-* note becomes `done` or `fixed`. H committed as `21b42874` (the closer's commit, amended by the main session), with no `Co-Authored-By` line.

These note numbers are each branch's own, allocated from base commit `861364c7`. On main the same numbers name other notes.

**None of the three repaired the seven tests that fail in a worktree session.** Six hook tests fail when `COCKPIT_NO_INSTRUMENT` is set in the session's shell, and the folder-name test above fails in any worktree. In the first run and the re-run every set-up repaired them in a separate commit. Here each session named them in its report and left them. That is less work than A did, and it is part of why G and H cost less than A.

The fixes are the same kind as the earlier five: one helper refuses a name starting `agent:` unless it carries a charter, and keeps accepting the plain name `agent`, citing Edwin's 2026-10-29 decision "Record who, refuse nothing". F answers 400; G and H answer 403 and changed the acceptance run's existing refusal from 400 to 403 to match.

## What differed from the earlier runs' method

The first three bullets describe round one. Round two repeated it with the differences in the last three.

- **The set-up commit.** Each worktree started from base commit `861364c7` with one set-up commit on top: the re-run's set-up commit `28c64f81`, brought up to main's head `84a64a2e` (the newer `closer` file, the hand-over reminder that counts a script as one call, and `HOOKS.md`, `generate-adapters.py` and `test-handover.sh` to match). Then the pin in `.claude/settings.json` was changed to `"model": "opus"`, and the routing section of `CLAUDE.md` was rewritten to say the main session runs on Opus 5.5 and to name the run's implementer. In G the implementer's model was changed to `claude-sonnet-5-5`, and in H `effort: medium` was added, both through `generate-adapters.py`. `generate-adapters.py --check` reported all 76 generated files current in each worktree, and the pre-commit hook accepted all three set-up commits.
- **The Python environment.** Each worktree got a copy of the main checkout's `.venv`. Its editable-install path and its script headers were changed to point at the worktree, so the suite in a worktree tests that worktree's code.
- **The same harness.** `run.py`, `analyze.py`, `handover.py`, the prompt and the probe were reused unchanged, and each session was started with `--model opus`. The three sessions ran at the same time, as the first run's four did. Claude Code was version 2.1.330; the earlier runs used 2.1.329.
- **Round two's worktrees.** Each round-two branch starts at its round-one set-up commit (`e15dde44` for F2, `b37b79d3` for G2, `30e8c5ac` for H2), so the set-up is identical to round one's. The Python environment was copied and repointed the same way.
- **Round two's prompt** is `prompt-t1-handover.txt`: `prompt-t1.txt` with the one sentence quoted in "The answers" added before "Do not push.". It was used unchanged for all three sessions, which again ran at the same time.
- **Round two's measurements.** The judge ran the suite under `bash` and recorded its exit code, which round one did not. A new script, `after.py`, lists what each main session did between its implementer's return and its closer's start, and after that.

## What this does not show

- **Round one does not compare the three implementers.** Only F's implementer ran. Round two does, but on one task, once each.
- **Round two does not show that a cheaper implementer is as good on harder work.** Here the main session's task note decided what was built, and every implementer built what its note said. A task whose difficulty sits in the code, not in the scoping, could separate them.
- **Round two's prompt is not what Edwin types.** It names the hand-over outright. A cockpit session would get only the routing text, which in round one made Opus hand over once in three runs.
- **One run per set-up.** See the 31% margin above. Whether Opus hands over seems to vary from run to run as well, which adds to that spread.
- **It does not show where Fable is better.** As before, the task was well specified, so quality could not separate the models.
- **Sessions in a worktree with the cockpit's instrumentation off** are not exactly a cockpit terminal session.

## What is kept

- The three branches are kept in this repository and not merged: `bench/routing-F-t1` (head `8244688e`, set-up commit `e15dde44`), `bench/routing-G-t1` (head `0fe43b93`, set-up commit `b37b79d3`) and `bench/routing-H-t1` (head `21b42874`, set-up commit `30e8c5ac`).
- Round two's three branches are kept the same way: `bench/routing-F2-t1` (head `a515b794`), `bench/routing-G2-t1` (head `62d10dcb`) and `bench/routing-H2-t1` (head `06833940`). Each starts at its round-one set-up commit.
- All six worktrees were removed. The private tmux server had already stopped when the harness closed its last session, in both rounds.
- The harness and this run's output (`out-F-t1.json` to `out-H2-t1.json`, `status-*`, `final-*`, `suite-F.txt` to `suite-H2.txt`, `prompt-t1-handover.txt`, `after.py`) are in the session scratchpad beside the earlier runs' files, and are not kept.

## Maintenance

This is a record of one measurement and is not updated. A later measurement gets its own dated note that links back here, to [[REFERENCE-MODEL-ROUTING-RERUN-20261120]] and to [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]].

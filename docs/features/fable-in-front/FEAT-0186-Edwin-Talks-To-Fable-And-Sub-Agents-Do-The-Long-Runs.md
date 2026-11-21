---
type: "[[feature]]"
id: FEAT-0186
aliases: ["FEAT-0186"]
title: "Edwin talks to Fable in every cockpit terminal, and sub-agents on Opus and Sonnet do the long runs"
status: doing
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-21
source:
  - "Edwin, 2026-11-20 (the original request): 'I would like to always use Fable as the model to talk to but this is quite expensive, so I would ideally like for Fable then to push any thing that can be handled by another model (the most suitable model for the task) to that model using sub agents.'"
  - "Edwin, 2026-11-20, answering card f6fba29daa23 on REFERENCE-MODEL-ROUTING-BENCHMARK-20261120: 'Accept — option 1: Build set-up C: Fable in front, with the closer, implementer and scout sub-agents on cheaper models, upstream in project-os, and make Fable the model in cockpit terminals (proposed); Can you implement this fully including the suggested adds and the main vs sub-agent share ...'"
  - "[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]"
goal: "Edwin talks to Fable in every cockpit terminal, while programming, close-out bookkeeping and bulk reading are handed to sub-agents on Opus and Sonnet. A session then costs about a third more than Opus alone, instead of about double."
requirements: []
tasks:
  - "[[TASK-0828-Project-Os-Generates-The-Implementer-Closer-And-Scout-Sub-Agents]]"
  - "[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]"
  - "[[TASK-0830-This-Repository-Runs-Fable-In-Front]]"
  - "[[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents]]"
  - "[[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin]]"
  - "[[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up]]"
  - "[[TASK-0834-The-Hand-Over-Reminder-Counts-A-Script-As-One-Call]]"
  - "[[TASK-0835-The-Large-Benchmark-Task-Runs-Three-Times-With-Opus-In-Front]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["model:claude-opus-5-5 (independent-reviewer, round 1, A)", "model:claude-opus-5-5 (independent-reviewer, round 1, B)", "model:claude-opus-5-5 (independent-reviewer, round 2)"]
review_date: 2026-11-20
review_verdict: approved
review_round: 2
review_response: "Both refuted claims are answered. The split's tooltip now says that the cost on main's card is Claude Code's own figure and can differ from the cockpit's estimate. The fleet criterion is amended to one commit per template change, and TASK-0832 lists project-os as the fifteenth repository. The exception to the unchanged-file claim is fixed in spend() with a test."
review_response_date: 2026-11-20
related:
  - "[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]"
  - "[[FEAT-0039]]"
  - "[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"
  - "[[RISK-0018-A-Fable-Session-That-Keeps-The-Work-Costs-About-Twice-Opus-Alone]]"
  - "[[project-os-dev#FEAT-0041-Project-Os-Mod]]"
---

# Edwin talks to Fable, and sub-agents do the long runs

## Goal

Every cockpit terminal starts a Claude session on Fable, and that session hands long runs to sub-agents on cheaper models. The implementer sub-agent (Opus) writes code and tests, the closer (Sonnet) does close-out bookkeeping, and the scout (Sonnet) does bulk reading. The benchmark of 2026-11-20 measured this set-up at 1.34 times the cost of Opus alone, against 2.19 for Fable alone. Each worker card shows how a session's cost splits between Fable and its sub-agents, so Edwin can see whether the hand-over is happening.

## As requested

> [!quote] As requested
> Edwin, 2026-11-20 (the original request): "I would like to always use Fable as the model to talk to but this is quite expensive, so I would ideally like for Fable then to push any thing that can be handled by another model (the most suitable model for the task) to that model using sub agents."
>
> Edwin, 2026-11-20, answering card f6fba29daa23 on [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]] ("Which model set-up should the cockpit terminals and project-os use?"): "Accept — option 1: Build set-up C: Fable in front, with the closer, implementer and scout sub-agents on cheaper models, upstream in project-os, and make Fable the model in cockpit terminals (proposed); Can you implement this fully including the suggested adds and the main vs sub-agent share ..."

The "suggested adds" are the hand-over reminder and the refusal of a model passed to a pinned agent (TASK-0829), and the re-run of the benchmark (TASK-0833). "The main vs sub-agent share" is the line on the worker card (TASK-0831).

## Why

The benchmark ran four set-ups once each on two real tasks ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]). All four produced correct work, so cost decided. In set-up C, Fable handed only the close-out to a sub-agent and wrote the fix itself. No hook can force a hand-over, so a reminder at about 15 tool calls is the lever this feature adds. The re-run measures whether it works.

## Scope

In scope:

- **Upstream, in `~/Dev/repos/project-os`.** Three new generated sub-agents, the per-prompt routing hint naming them, the rule for who does what stated once in a template-owned file, and two new hooks (the reminder and the refusal). This repository's copies are regenerated by the template sync and never hand-edited.
- **Here.** The template sync, the `fable` pin in `.claude/settings.json`, a rewritten "Model routing" section in `CLAUDE.md`, and the cost split on the worker card.
- **The fleet.** The sync and one local commit in each of the other 15 repositories that have a `SNAPSHOT.yaml`. Nothing is pushed.
- **A second measurement**, in its own dated reference note.

Out of scope:

- Forcing a hand-over. The reminder is advice; Fable may still do the work itself.
- Codex model pins. Codex gets the three agent profiles without pins, as it does for the planner and reviewer today.
- Changing which model reviews. The reviewer's model is not a gate ([[project-os-dev#ADR-0013]]).
- The 12 fleet repositories without a `model` pin. They already run Fable, because Edwin's own `~/.claude/settings.json` sets `"model": "fable"` (read 2026-11-20).

## Acceptance

- A new cockpit terminal in this repository starts a Claude session on Fable, and the project line shows no wrong-model warning.
- With a task at `doing` in focus, the per-prompt project-os line names the `implementer` sub-agent.
- `ls .claude/agents` in this repository lists five agents (closer, implementer, independent-reviewer, planner, scout), and `python3 tools/scripts/generate-adapters.py --check` reports nothing drifted.
- In a main session, about 15 tool calls in one turn add one reminder to hand over; a sub-agent's own calls do not count toward it. In Code Mode a script counts as one call, whatever it calls inside (added 2026-11-20 with TASK-0834, after the re-run showed the reminder 14 times in 90 seconds).
- An Agent call that passes `model` for an agent whose file pins one is refused with a message naming the pin.
- The main worker card shows one line splitting the session's estimated cost, for example "main 71% · sub-agents 29% (Opus 21%, Sonnet 8%)". A session that has used no sub-agent shows "main 100% · no sub-agents", because that is the case Edwin most needs to notice.
- Each of the other 15 fleet repositories has its new local commits naming only the synced files, or is listed as skipped with the reason. (Amended 2026-11-20 after review: this read "one new local commit". The template changed three times on the day, so each synced repository has one commit per change. project-os, the fifteenth, is the source and is listed with its own commits.)
- A new dated reference note records the re-run and links [[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]].

## Verification

Run on 2026-11-20, on the tree committed as `7f8fcb4f` (the cost split) on top of `bf86e088` (the set-up).

- Full Python suite, `.venv/bin/pytest -q`: 2773 passed, 17 skipped.
- Desktop suite, `node --test tests/*.test.mjs` in `desktop/`: 542 passed, 0 failed.
- [[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent|TST-0117]], the cost split: 9 passed. Three deliberate breaks each failed a case.
- [[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States|TST-0118]], the hooks, the per-prompt line and the generated agents, `bash tools/scripts/test-handover.sh`: 50 assertions, 0 failures, here and in `~/Dev/repos/project-os`. `bash tools/scripts/test-hooks.sh` there: 0 failures.
- `bash tools/scripts/validate-docs.sh`: OK. `python3 tools/scripts/generate-adapters.py --check`: all generated files current.
- Seen in use, in the session that built this: the reminder appeared at that turn's 15th tool call and every 30 after; `claude -p` started in this folder with no `--model` answered from `claude-fable-5-2`; a close-out sub-agent waited on the verification gate's question, which led to one more sentence in the generated `closer` (project-os `d815ee9`).
- The re-run ([[REFERENCE-MODEL-ROUTING-RERUN-20261120]]): both tasks correct. The large task cost 1.30 times Opus alone and the session handed the fix to the `implementer`; both tasks together cost 1.47 times, against 1.34 in the first run, which is inside the spread between two single runs.
- After the re-run the reminder was changed to count a Code Mode script once ([[TASK-0834-The-Hand-Over-Reminder-Counts-A-Script-As-One-Call|TASK-0834]]). `bash tools/scripts/test-handover.sh` then: 54 assertions, 0 failures, here and in project-os. The Python and desktop suites were not run again, because no file they cover changed.
- The fleet: seven of the fifteen other repositories are synced and five refuse every commit for a reason of their own ([[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin|TASK-0832]], Outcome).
- After the review (below): full Python suite again, `.venv/bin/pytest -q`: 2774 passed, 17 skipped. Desktop suite: 542 passed, 0 failed.

Still owed: [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents]], the check Edwin walks in a cockpit terminal.

## Review

Round 1, 2026-11-20. Two reviewers in clean contexts, both Opus 5.5, worked from one packet covering the commits up to `473b959c`. The packet's diff was 2,401 lines, over the 1,500 the playbook warns at; the size was accepted and the review was not split. Both returned **changes requested**.

They broke four guards between them, and a test caught each: the Code Mode check and the sub-agent check in `handover-reminder.sh`, the model comparison in `agent-model-pin.py`, and the unchanged-file check in `session_cache.spend`.

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | A new cockpit terminal starts a Claude session on Fable, and the project line shows no wrong-model warning. | holds for the setting; not checked for the warning | `.claude/settings.json` reads `"model": "fable"`. The warning shows only in a live terminal, which is TST-0116, still owed. |
| 2 | The per-prompt line names the `implementer`. | holds | `model-routing-hint.sh`, case `doing\|active`; `test-handover.sh` asserts all three names. |
| 3 | Five agents, and `--check` reports nothing drifted. | holds | `ls` printed the five; "all 76 artifacts current". |
| 4 | The reminder at about 15 calls; a sub-agent's calls not counted; a Code Mode script counted once. | holds, all three parts | Removing the `agent_id` check failed 2 assertions; removing the `repl_` check failed 2. |
| 5 | A `model` passed to a pinned agent is refused with a message naming the pin. | holds | Making `same_model` always true failed 3 assertions. |
| 6 | The split line on main's card, and "main 100% · no sub-agents". | holds, both parts | `workerShareLine`; `worker-cards.test.mjs` 27 passed. |
| 7 | Each of the other 15 repositories has one new local commit, or is listed as skipped. | **refuted** | The synced repositories carry two or three commits each, and TASK-0832's table accounted for 14 repositories, not 15. |
| 8 | A dated reference note records the re-run and links the first note. | holds | The link appears 3 times in the note. |
| S | Scope: upstream agents, hint and hooks; here the sync, the pin, the routing section and the split; nothing pushed. | holds for what was looked at | Not checked: that the routing rule is stated in one file only, the `CLAUDE.md` wording, and "nothing pushed". |
| T1 | TST-0116 fails when its behaviour is broken. | not checked | A manual check, not walked. |
| T2 | TST-0117 fails when its behaviour is broken. | holds | Forcing a re-read failed `test_finished_sub_agents_are_not_read_again`. |
| T3 | TST-0118 fails when its behaviour is broken. | holds | Three guards, 2, 2 and 3 failures. |
| A1 | Author's claim: the split and the card's existing cost figure are priced from the same table, so they cannot disagree. | **refuted** | Main's dollar figure is `cost.total_cost_usd`, which Claude Code reports. Only the sub-agent cards' figures come from `session_cache`. |
| A2 | Author's claim: an unchanged transcript file is not opened again. | holds, with one exception | A file whose last line has no newline was opened on every poll. |

What was done with the findings:

- **Claim 7.** The criterion is amended above: one commit per template change. TASK-0832's table now lists project-os, the fifteenth repository, with its four commits.
- **Claim A1.** The claim was wrong, and TASK-0831's Outcome had already said the two figures differ. The tooltip now says it in full: "The cockpit's estimate at list prices from the transcripts. The cost on this card is Claude Code's own figure and can differ." The Impact analysis line below is corrected.
- **Claim A2's exception.** Fixed: `spend()` remembers the size it saw. A new test fails without the change.
- **The pin hook lets a bare family through** when it names the pinned model's own family, such as `model: "opus"` for an agent pinned to Opus 5.5. Left as it is: the hook exists to stop a different model, and that call changes nothing.
- **The reminder skips any input that contains the text `"agent_id"`.** Left as it is; the hook's comment and HOOKS.md accept the rare lost count.
- **Not about this feature's code:** the review-budget hook (HC-010) counts every call inside a Code Mode script, and one reviewer saw its count drop back to 1 twice. Reported to Edwin in the session's summary; not changed here.

**Round 2, 2026-11-20: approved.** One reviewer in a clean context (Opus 5.5) worked from a packet holding the table above and the diff since `473b959c`. It answered *fixed* for all three findings. For claim 7 it read the amended criterion and counted 15 rows in TASK-0832's table. For A1 it read the new tooltip and ran `node --test tests/worker-cards.test.mjs` (27 passed). For A2's exception it put the old condition back in `spend()` and saw `test_a_file_ending_in_an_unfinished_line_is_not_read_again` fail, then restored the file.

The review is ahead of the status it gates. The feature stays at `doing` until the items under "Next actions" are settled; no code is expected to change before then.

## Next actions

1. ~~**Edwin: card 1deb6243c106 on TASK-0833.**~~ Settled 2026-11-21: Edwin accepted, and TASK-0833 is `done`. Its result is a note, so no test is linked.
2. **Edwin: walk [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]]** in a new cockpit terminal. The split line on main's card needs the cockpit app restarted once, because the built files changed while it was running.
3. **TASK-0832: five repositories refuse every commit** because their own validator fails (project-os-deck, project-os-dev, edankert.com, your-sudoku, obsidian-supernote-sync). When one passes, run the sync there and commit the files it changed; in project-os-deck also change the pin from `opus` to `fable`. The task's Outcome has the errors per repository.
4. **[[TASK-0835-The-Large-Benchmark-Task-Runs-Three-Times-With-Opus-In-Front|TASK-0835]]: a measurement for a possible Opus-in-front mode** (Edwin, 2026-11-21: "measure it first"). The large benchmark task ran six times with Opus as the main session and three different implementers; the result is in [[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]. The task is `done` since 2026-11-21, approved by Edwin on card c045fad58120. Card fb04d84b5625 on the task still waits for him: what to build from the result. Edwin answered on 2026-11-21: "Build the switch; with Opus in front the implementer runs on Sonnet 5.5". The switch is its own feature, [[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To|FEAT-0187]], because this feature's review is already approved and the switch adds capability.
5. When 2 to 4 are settled, set the feature to `done`. The review above covers it.

## Impact analysis

Run 2026-11-20 against the features, requirements and decisions that share these areas. No requirement is contradicted.

- [[FEAT-0039]] (done) put the planner and reviewer on Fable and the main session on Opus. This feature reverses the main session's model. FEAT-0039's note stays as the record of that earlier decision; it is not edited.
- **`CLAUDE.md` is wrong today.** Its "Model routing" section says the planner is pinned to `claude-fable-5`; `.claude/agents/planner.md` says `claude-opus-5-5`. TASK-0830 replaces the section.
- [[REQ-0019-Agent-Fleet-Visibility]] (cost on one screen) is a constraint on TASK-0831: the split must use the same price table as the worker card's existing cost, so the two never disagree. *As built, and corrected after review on 2026-11-20:* this holds for the sub-agent cards, whose `~$` figures come from that table. The dollar figure on main's card is Claude Code's own total and is not priced by the cockpit, so it can differ from the split's amounts; the tooltip says so.
- [[project-os-dev#FEAT-0041-Project-Os-Mod]] draws the wrong-model warning by comparing the session's model with the repository's pin. Changing the pin to `fable` is what clears the warning; no code change there is expected.
- [[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]'s Out of Scope says the project-os hooks must not be built in this repository, because that forks a template-owned file. Tasks 1 and 2 build them upstream, which is what that bullet asks.
- **Resuming keeps the old model.** A resumed Opus session stays on Opus whatever the pin says (CLAUDE.md, "Model routing"). This is a routing surprise, not a defect, and the new section must keep saying so.

## Risk scan

Three triggers apply. A new configuration surface: the reminder's call count is set by an environment variable. A new hook that refuses a call: a defect in it could block a legitimate hand-over. A cost increase: Fable in front costs more than Opus alone, and about double if it keeps the work. The cost hazard is [[RISK-0018-A-Fable-Session-That-Keeps-The-Work-Costs-About-Twice-Opus-Alone]]. The refusal is narrow (only a `model` passed for an agent whose file pins one) and is covered by the upstream hook tests.

## Phase

This feature sits in PHASE-046 beside [[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode|FEAT-0185]], which also set how every cockpit terminal starts Claude. The phase's goal is about the channel between a session and the cockpit; its bounds do not exclude this, and no new phase is opened (CLAUDE.md, "When to open a phase").

## Links

- Tasks: [[TASK-0828-Project-Os-Generates-The-Implementer-Closer-And-Scout-Sub-Agents]], [[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]], [[TASK-0830-This-Repository-Runs-Fable-In-Front]], [[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents]], [[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin]], [[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up]], [[TASK-0834-The-Hand-Over-Reminder-Counts-A-Script-As-One-Call]]
- Plan: `docs/features/fable-in-front/plan/PLAN.md`
- Blueprint: commit `216d88ca` on branch `bench/routing-C-t1` (its `.claude/agents/*.md` and the "Model routing (who does what)" section of its `CLAUDE.md`)

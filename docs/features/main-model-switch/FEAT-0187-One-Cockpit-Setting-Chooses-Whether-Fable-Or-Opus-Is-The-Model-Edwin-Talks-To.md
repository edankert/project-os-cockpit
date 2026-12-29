---
type: "[[feature]]"
id: FEAT-0187
aliases: ["FEAT-0187"]
title: "One cockpit setting chooses whether Fable or Opus is the model Edwin talks to"
status: doing
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-21
updated: "2026-12-29"
source:
  - "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
  - "[[TASK-0835-The-Large-Benchmark-Task-Runs-Three-Times-With-Opus-In-Front]]"
  - "Edwin, 2026-11-21, asking before the measurement: a setting 'where either Fable is the orchestrator or Opus (and no Fable used in that case)', with the hand-off agent then 'either sonnet or opus with a lower effort setting'."
  - "Edwin, 2026-11-21, answering card fb04d84b5625 on TASK-0835 ('What should be built from the Opus-in-front measurement?'): 'Accept — option 1: Build the switch; with Opus in front the implementer runs on Sonnet 5.5 (proposed)'"
goal: "A setting in the cockpit app chooses whether the Claude session Edwin talks to in a cockpit terminal runs on Fable or on Opus. With Opus chosen, no Fable runs at all and the implementer sub-agent runs on Sonnet 5.5; with Fable chosen, everything stays as FEAT-0186 built it."
requirements: []
tasks:
  - "[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]"
  - "[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"
  - "[[TASK-0839-FEAT-0187-Review-Round-1-Fixes]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["model:claude-opus-5-5 (independent-reviewer, round 1, A)", "model:claude-opus-5-5 (independent-reviewer, round 1, B)"]
review_date: 2026-11-21
review_verdict: approved
review_round: 1
related:
  - "[[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]"
  - "[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"
  - "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
  - "[[FEAT-0027]]"
  - "[[project-os-dev#FEAT-0041-Project-Os-Mod]]"
  - "[[RISK-0019-The-Transcript-Record-The-Pin-Hook-Reads-Is-Not-A-Documented-Format]]"
  - "[[RISK-0020-A-Resumed-Session-Keeps-Its-Saved-Model-Whatever-The-Cockpit-Setting-Says]]"
  - "[[RISK-0021-The-Cockpit-Model-Setting-Also-Reaches-Folders-That-Are-Not-Projects]]"
  - "[[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass]]"
---

# One cockpit setting chooses whether Fable or Opus is the model Edwin talks to

## Goal

A choice in the cockpit app's settings decides which model the Claude session in every cockpit terminal runs on: Fable, Opus, or each project's own setting. With Opus chosen, no Fable runs: the main session is Opus 5.5, and the sub-agent that writes code and tests (the `implementer`) runs on Sonnet 5.5 instead of Opus. With Fable chosen, or with the default of each project's own setting, nothing changes from what [[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs|FEAT-0186]] built.

## As requested

> [!quote] As requested
> Edwin, 2026-11-21, before the measurement: he asked whether there could be a setting "where either Fable is the orchestrator or Opus (and no Fable used in that case)", and whether the hand-off agent should then be "either sonnet or opus with a lower effort setting". His answer then was "measure it first".
>
> Edwin, 2026-11-21, answering card fb04d84b5625 on [[TASK-0835-The-Large-Benchmark-Task-Runs-Three-Times-With-Opus-In-Front|TASK-0835]] ("What should be built from the Opus-in-front measurement?"): "Accept — option 1: Build the switch; with Opus in front the implementer runs on Sonnet 5.5 (proposed)".

## Why

The measurement in [[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]] ran the large benchmark task six times with Opus as the main session. Every one of those runs cost less than Fable in front ($6.25), by more than the 31% that two equal runs once differed by. With the implementer on Sonnet 5.5 the run cost $2.49, the cheapest of the three implementers, though not by a margin that counts; it was also the only complete fix in round two. Edwin chose Sonnet for the implementer on that basis.

**Why a new feature and not more tasks under FEAT-0186.** FEAT-0186's independent review is already approved (round 2, 2026-11-20), and that approval covers what FEAT-0186 built. This switch adds capability: a new setting, a new generated file and a new behaviour of the pin hook. Adding it to FEAT-0186 would put unreviewed work under an approved verdict.

## What was verified before this was planned

All five points were checked by experiment on 2026-11-21 in Claude Code 2.1.330. They are the basis of the design below.

1. **`ANTHROPIC_MODEL` wins over the project's pin.** An environment variable `ANTHROPIC_MODEL` in a session's environment beats `"model"` in the project's `.claude/settings.json`. A folder pinned to `sonnet` ran Haiku when started with `ANTHROPIC_MODEL=haiku`.
2. **A hook can change the model of a hand-over.** A PreToolUse hook on the Agent tool can answer `permissionDecision: "allow"` with `updatedInput` holding the whole `tool_input` plus `"model"`. The sub-agent then runs on that model although its agent file pins another: a file pinned to Sonnet ran Haiku. The Agent tool's `model` parameter takes family names (`sonnet`, `opus`, `haiku`, `fable`).
3. **The same rewrite works inside a Code Mode script.** A hand-over made inside a script (the hook sees a `tool_use_id` starting `repl_`) is rewritten the same way. This was checked in an interactive session, because `claude -p` has no Code Mode.
4. **The hook is not told the main session's model.** The PreToolUse input has these keys only: `cwd`, `effort`, `hook_event_name`, `permission_mode`, `prompt_id`, `session_id`, `tool_input`, `tool_name`, `tool_use_id`, `transcript_path`, and `agent_id` when a sub-agent makes the call. The main session's transcript does hold the model: before the hook runs, it already has an `api-request` record for the current request with `params.model` and `querySource: "repl_main_thread"`, and each assistant message carries `message.model`.
5. **Effort.** From the benchmark: a line `effort: medium` in an agent file works, and a Sonnet sub-agent runs at medium effort with no setting at all.

## Design

Settled by Edwin's answer; recorded here, not open for redesign.

**The routing table.** One table says, for each main-session model family, which model each generated sub-agent runs on. `tools/scripts/generate-adapters.py` in project-os owns it, beside the model constants it already has, and writes it as a generated file the hook can read (proposed: `.claude/project-os-routing.json`). The generator's `--check` covers that file like every other generated file. Today's pins are the Fable row and stay in the agent files as the default.

| Sub-agent | Main session on Fable (today's pins) | Main session on Opus |
|---|---|---|
| `implementer` | Opus 5.5 | **Sonnet 5.5** |
| `closer` | Sonnet 5.5 | Sonnet 5.5 |
| `scout` | Sonnet 5.5 | Sonnet 5.5 |
| `planner` | Opus 5.5 | Opus 5.5 |
| `independent-reviewer` | Opus 5.5 | Opus 5.5 |

**The pin hook learns the main session's model** (HC-014, `agent-model-pin.py`), in this order: the last main-thread request in the transcript, reading only the tail of the file; else `ANTHROPIC_MODEL`; else `"model"` in `.claude/settings.local.json`, then `.claude/settings.json`, then `~/.claude/settings.json`; else unknown.

**What the pin hook does with it.**

- The table gives this agent another model than its file pins, and the call passes no `model`: the hook rewrites the call with the table's model (point 2).
- The call passes the table's model: allowed.
- The call passes any other model: refused as today, and the message names the model that applies.
- A call made by a sub-agent (`agent_id` present), or a main model the hook cannot learn: nothing changes.
- Anything unexpected: the hook lets the call through (it fails open), as today.

**The wrong-model warning** (HC-011, in the project-os plugin): when `ANTHROPIC_MODEL` is set and the session runs that model, there is no warning. The person chose the model for this terminal, and Claude Code itself ranks that choice above the pin (point 1).

**The cockpit setting.** A new value in the cockpit's persisted app settings: Fable, Opus, or each project's own setting. The last is the default and changes nothing. The shell the cockpit gives each terminal exports `ANTHROPIC_MODEL=fable` or `ANTHROPIC_MODEL=opus`; a value the person set themselves is kept. Cockpit terminals live in tmux and outlive the app, so the choice must reach the next Claude session started in a terminal that is already open, not only new terminals. A `claude` alias of the person's is left alone. The strip above the terminal repeats the wrong-model warning and must agree with the plugin's new rule.

## Scope

In scope:

- **Upstream, in `~/Dev/repos/project-os`** ([[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session|TASK-0836]]): the routing table and its generated file, the pin hook's new behaviour, the warning's new rule, the hook contracts in `tools/instructions/HOOKS.md`, the adapter's "Delegation and model pins" section, and the tests. Template-owned files are edited there and reach this repository by `tools/scripts/sync-project-os.sh`.
- **The fleet**: after the upstream commit, the sync into this repository and into the seven fleet repositories that took the last sync, as in [[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin|TASK-0832]]. Nothing is pushed.
- **Here** ([[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus|TASK-0837]]): the setting and where it is shown, the generated shell, the strip's warning, the "Model routing" section of `CLAUDE.md`, and the capability register row.

Out of scope:

- **A Sonnet or Haiku main session.** The table has two rows. Any other main model changes nothing.
- **Effort per row.** Edwin chose Sonnet 5.5 for the implementer, not Opus at medium effort, so no agent file gains an `effort:` line.
- **Forcing a hand-over.** The measurement showed that Opus in front, with the routing text alone, handed the programming over in one run of three. The reminder hook (HC-013) stays the only lever, as in FEAT-0186.
- **Codex.** Codex sessions do not read `ANTHROPIC_MODEL` and keep their own profiles.
- **The five fleet repositories whose validators refuse every commit** (TASK-0832, Outcome). They receive the change when they can commit ([[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass|RISK-0022]]).

## Acceptance

- With the cockpit set to Opus, a Claude session started in a cockpit terminal that was already open before the switch runs Opus 5.5, and neither the project-os line nor the strip above the terminal shows a wrong-model warning.
- In that session, a hand-over to the `implementer` that passes no `model` runs on Sonnet 5.5, and the main worker card's split line shows the implementer's cost under Sonnet.
- In that session, a hand-over to the `closer` or `scout` runs on Sonnet 5.5, and to the `planner` or `independent-reviewer` on Opus 5.5, unchanged.
- With the cockpit set to Fable, the implementer runs on Opus 5.5 again, and no hand-over is rewritten.
- With the default, each project's own setting, the shell exports no `ANTHROPIC_MODEL`, and every pin works as it does today.
- An `ANTHROPIC_MODEL` the person set in their own shell is kept, whatever the cockpit setting says.
- A hand-over that passes the table's model is allowed; one that passes another model is refused, and the message names the model that applies.
- A hand-over made by a sub-agent, and one made when the hook cannot learn the main session's model, is neither rewritten nor refused for that reason.
- `python3 tools/scripts/generate-adapters.py --check` reports the routing table's generated file as current, and reports it as drifted after a hand edit.
- `CLAUDE.md`, "Model routing", shows a column per main model and says how to switch; `docs/reference/cockpit-capability-register.md` has the setting's row.

## Verification

Last full runs, 2026-11-21, after the review fixes of TASK-0839, each in the foreground:

- The full Python suite, `.venv/bin/pytest -q`: 2783 passed, 17 skipped. Plain `python3 -m pytest` does not work on this machine, because pytest is installed only in `.venv`.
- The desktop suite, `cd desktop && npm run build && COCKPIT_DESKTOP_PYTHON=<repo>/.venv/bin/python node --test-timeout 20000 --test tests/*.test.mjs`: 551 tests, 551 pass, 0 fail.
- The hand-over hooks, `bash tools/scripts/test-handover.sh`: 98 assertions, 0 failures.
- The plugin's tests, `command claude plugin test tools/adapters/claude-code/plugin`: 40 pass, 0 fail.
- `python3 tools/scripts/generate-adapters.py --check`: all 77 artifacts current.
- One live check with the committed hook and table, outside the cockpit: `claude -p` with `ANTHROPIC_MODEL=opus` used Opus 5.5 and Sonnet 5.5 for a hand-over to a stand-in `implementer`; with `fable` it used Fable 5.2 and Opus 5.5.

Not verified by anyone: the settings row in the running app, and a real session in a cockpit terminal after switching. That is the walk TST-0123.

Each task names its test notes: [[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names|TST-0119]] and [[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal|TST-0120]] for TASK-0836, [[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal|TST-0121]] and [[TST-0122-The-Strip-Above-The-Terminal-Agrees-With-The-Plugin-On-The-Chosen-Model|TST-0122]] for TASK-0837, and the walked check [[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus|TST-0123]] for the feature.

## Review

Round 1, 2026-11-21. Two reviewers in clean contexts, both Opus 5.5, worked from one packet covering the commits `74246d9c` and `a4592501`. The packet's diff was 2,046 lines, over the 1,500 the playbook warns at; the size was accepted and the review was not split. Both returned **approved** and refuted no claim, so there is no round two.

Between them they removed five guards, and a test caught each: the sub-agent check in `agent-model-pin.py` (2 failures in `test-handover.sh`, both reviewers), the `preexec` registration in the generated zshrc (2 failures), the check that keeps the person's own model (1 failure, both reviewers), the chosen-model check in the plugin's `register.ts` (39 pass, 1 fail) and the same check in `model_pin.py` (2 failed, 9 passed).

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | Set to Opus, a session in a terminal that was already open runs Opus 5.5, and neither the project line nor the strip shows a wrong-model warning. | holds for each mechanism; not checked live | The shell: without the `preexec` registration, "a shell that is already open follows a change of the setting at its next command" fails. The project line and the strip: removing either chosen-model check fails its tests. That Opus 5.5 really runs needs the walk TST-0123. |
| 2 | In that session a hand-over to the `implementer` with no `model` runs on Sonnet 5.5, and main's card shows its cost under Sonnet. | the rewrite holds; the card is not checked | `test-handover.sh` asserts "implementer with no model is allowed with updatedInput = the call + model sonnet", also for a Code Mode call. Reviewer B confirmed that real transcripts carry the record the hook reads. The card needs the walk. |
| 3 | The `closer` and `scout` run on Sonnet 5.5, the `planner` and `independent-reviewer` on Opus 5.5, unchanged. | holds | The table's Opus row differs from the Fable row only in `implementer`. The `closer` and `planner` had cases of their own; `scout` and `independent-reviewer` had none (see below). |
| 4 | Set to Fable, the implementer runs on Opus 5.5 and no hand-over is rewritten. | holds | "route, Fable main: implementer with no model is not rewritten" passes. |
| 5 | With the default the shell exports no `ANTHROPIC_MODEL`. | holds | An empty or missing file reaches the `unset` branch; the main-model tests pass. |
| 6 | An `ANTHROPIC_MODEL` the person set is kept, whatever the setting says. | holds, with two exceptions | Removing the guard fails 1 test. The exceptions: a value equal to the cockpit's choice, and an empty value (see below). |
| 7 | The table's model is allowed; another is refused, and the message names the model that applies. | holds | The allow and deny cases pass; the denial reads "gives it claude-sonnet-5-5 for this main session (the file's pin is claude-opus-5-5)". |
| 8 | A sub-agent's hand-over, and one where the main model is unknown, is neither rewritten nor refused for that reason. | holds | Removing the `agent_id` check fails 2 assertions. "none of them gives a model, so nothing changes" passes. |
| 9 | `generate-adapters.py --check` reports the table as current, and as drifted after a hand edit. | holds | "all 77 artifacts current"; the stale-table test passes. |
| 10 | `CLAUDE.md` has a column per main model and says how to switch; the register has the setting. | holds | Both reviewers read the table, the "How to switch" paragraph and the three register rows. |
| S1 | Scope, upstream: the table, the hook, the warning rule, HOOKS.md, ADAPTER.md, the tests. | holds; ADAPTER.md not read | Neither reviewer read the ADAPTER.md part of the diff. |
| S2 | Scope, fleet: the sync here and in seven repositories; nothing pushed. | holds for the sync; "nothing pushed" not checked | Reviewer A found template commit 9589806 and the table in this repository and seven others. |
| S3 | Scope, here: the setting, the generated shell, the strip's warning. | holds | Read in `app-settings.ts`, `index.html`, `renderer.ts` and `sidecar.ts`; covered by the tests above. |
| T119–T122 | Each of TST-0119, TST-0120, TST-0121 and TST-0122 fails when its behaviour is broken. | holds | One guard removal or more per test note, listed above. |
| T123 | TST-0123 fails when its behaviour is broken. | not checked | A manual check that has not been walked. |

What was done with what they noticed (TASK-0839):

1. **The full test run was missing from this note.** Both said so. The runs were recorded in the two change notes only. "Verification" above now has them, run again after the fixes below.
2. **An empty value the person set was replaced.** Reviewer A noticed it. A person who exports `ANTHROPIC_MODEL` as an empty value had it overwritten, because an unset marker also reads as empty. Fixed: the shell function checks that the marker is set before it compares. The test has a case for it and fails with the old comparison.
3. **A value equal to the cockpit's choice cannot be told from the cockpit's own.** Both noticed it. Not changed: the shell has nothing else to tell them apart by. The change note and the register now state it.
4. **The strip stays quiet for a session on the chosen model that was started outside the cockpit.** Both noticed it. Not changed: the sidecar does not see a session's environment, which is also why it may warn about a model the person exported. The change note and the register now state it.
5. **`scout` and `independent-reviewer` had no test case of their own under an Opus main session.** Reviewer B noticed it. Two cases added in project-os (commit 26bcede) and synced here; `test-handover.sh` has 98 assertions.
6. **The hook answers "allow" when it adds a model, which also skips the permission question for that hand-over.** Reviewer B asked whether that is intended. It is; HC-014 in `tools/instructions/HOOKS.md` now says so (same commit).
7. **The packet names `python3 -m pytest -q` as this repository's suite**, which fails here. Not changed: that line comes from `review-packet.py`, which is the template's. "Verification" above names the command that works.

The seven fleet repositories stay on template commit 9589806. Commit 26bcede changes no behaviour of the hook, so it reaches them with the next template sync.

Reviewer A created and deleted one backup file outside its scratch folder, `/tmp/ai.bak`. Neither reviewer changed a file in the repository.

## Impact analysis

Run 2026-11-21 against the features, requirements and decisions that share these areas. No requirement is contradicted; two contracts change meaning and are named here so the change is deliberate.

- **[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs|FEAT-0186]]** (doing, review approved). Its pins stay as the Fable row, so its acceptance still holds with Fable or the default chosen. One acceptance line changes meaning: "An Agent call that passes `model` for an agent whose file pins one is refused". Under this feature a call that passes the *table's* model is allowed, even when it differs from the file's pin. That is a contract change to HC-014, whose title today is "A hand-over leaves the model to the agent's file". HOOKS.md must restate the contract, and FEAT-0186's note stays the record of the earlier rule.
- **HC-011 and [[project-os-dev#FEAT-0041-Project-Os-Mod]]**. The wrong-model warning was built under FEAT-0041 in project-os-dev, and its walked check is project-os-dev's TST-0047. The new rule (no warning when `ANTHROPIC_MODEL` chose the model) narrows when that warning appears. project-os-dev is one of the five repositories that refuse every commit, so the change cannot be recorded there as a task until its validator passes.
- **[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode|FEAT-0185]]** (done) switched on Code Mode in the same generated shell, with a marker so that a cockpit started from a cockpit terminal does not inherit the cockpit's own value (`terminal.ts`, `inheritedValue`). `ANTHROPIC_MODEL` needs the same treatment, or a cockpit started from a cockpit terminal would treat the cockpit's choice as the person's own and keep it.
- **[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands|FEAT-0162]] / TASK-0687** built the strip's copy of the warning in `src/project_os_cockpit/model_pin.py`, whose rules must equal the plugin's. TASK-0837 keeps them equal.
- **[[FEAT-0027]]** owns the app settings file and its `externalHook` toggle, and [[RISK-0004-Hook-Injection-Surface|RISK-0004]] says the app touches `~/.claude` only through that toggle. This feature writes nothing under `~/.claude`; the pin hook only reads `~/.claude/settings.json`.
- **[[REQ-0019-Agent-Fleet-Visibility]]** (cost on one screen). The split line on the worker card already prices each sub-agent by the model its transcript records, so a Sonnet implementer shows under Sonnet with no change there.
- **Phase.** PHASE-046's Out of Scope says the project-os hooks must not be built in this repository. TASK-0836 builds them upstream, as that bullet asks.

## Risk scan

Four triggers apply, and each has a risk note.

- **A dependency on an undocumented format.** The pin hook reads the main session's model from an `api-request` record in the transcript. The fallbacks cover its absence, but a changed record could give a wrong model rather than none ([[RISK-0019-The-Transcript-Record-The-Pin-Hook-Reads-Is-Not-A-Documented-Format|RISK-0019]]).
- **A new configuration surface that outranks the pin.** `ANTHROPIC_MODEL` exported by the cockpit beats every project's pin. A resumed session ignores it ([[RISK-0020-A-Resumed-Session-Keeps-Its-Saved-Model-Whatever-The-Cockpit-Setting-Says|RISK-0020]]), and it also reaches folders that are not project-os projects ([[RISK-0021-The-Cockpit-Model-Setting-Also-Reaches-Folders-That-Are-Not-Projects|RISK-0021]]).
- **A new generated file** (`.claude/project-os-routing.json`) in every synced repository, covered by `--check`.
- **A fleet that stays split.** Five repositories will not receive the template change until their validators pass ([[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass|RISK-0022]]).

## Phase

This feature sits in [[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin|PHASE-046]] beside FEAT-0185 and FEAT-0186, which also set how every cockpit terminal starts Claude. No new phase is opened (CLAUDE.md, "When to open a phase").

## Choices made inside the design

These three questions came from reading the code against the design. None changes the design. The main session settled each on 2026-11-21, before either task was built; the answers follow the list.

1. **How the strip learns the model the cockpit chose.** `model_pin.warning(agent, model, pin)` in `src/project_os_cockpit/model_pin.py` is given the session's model and the repository's pin, nothing else. The sidecar is spawned with the app's own environment (`desktop/src/ipc/sidecar.ts`), not a terminal's, so it cannot see `ANTHROPIC_MODEL`, and the setting can change while the sidecar runs. Something must carry the chosen model to it: for example the cockpit plugin's hook payload naming `ANTHROPIC_MODEL`, or the shell telling the sidecar the setting.
2. **How a terminal that is already open picks up a changed setting.** An `export` in the generated zshrc runs once, when the shell starts. The codex wrapper gets a fresh value because it is a shell function that runs a regenerated file at each launch, but `claude` has no wrapper today. Two ways fit the design: a zsh `precmd` hook that reads a regenerated file before each prompt, or a `claude` shell function like the codex one (zsh runs an alias before a function, so a person's own `claude` alias would still win and the setting would not apply there). Either way, a shell started before the build that ships this has neither, and needs a new shell once.
3. **Family name or full model ID on the rewrite.** The table holds full IDs such as `claude-sonnet-5-5`, and point 2 found that the Agent tool's `model` takes family names. A rewrite to `sonnet` runs whatever Claude Code currently maps `sonnet` to, which is not pinned to 5.5. Whether a full ID is accepted in `updatedInput` was not checked.

**Answer to 1: one small file carries the choice.** The cockpit app writes the chosen value (`fable`, `opus`, or nothing for each project's own setting) to one file in its own instrument folder, the folder that already holds the generated shell files. The shells read that file (answer 2), and the sidecar is given the file's path in its environment when the app starts it and reads the file each time it works out the warning. A session whose model is the chosen one shows no warning on the strip. A sidecar started by hand has no such path and behaves as today. One limit is accepted: the sidecar cannot see an `ANTHROPIC_MODEL` a person set in their own shell, so in that case the strip can still warn where the plugin does not.

**Answer to 2: a `precmd` hook.** The generated zshrc registers a function that zsh runs before each prompt (`precmd`). It reads the file from answer 1 and exports or clears `ANTHROPIC_MODEL`, together with a marker variable that says the value is the cockpit's. A value with no marker is the person's own and is never touched. No `claude` function is added, so a person's `claude` alias keeps working. A shell started before the build that ships this needs one new shell.

**Answer to 3: the experiment in TASK-0836 decides.** If `updatedInput` accepts a full ID, the rewrite passes the full ID, because that pins the version. If it accepts only a family name, the rewrite passes the family name, and the note says so.

## Links

- Tasks: [[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]], [[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]
- Tests: [[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names]], [[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal]], [[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal]], [[TST-0122-The-Strip-Above-The-Terminal-Agrees-With-The-Plugin-On-The-Chosen-Model]], [[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus]]
- Plan: `docs/features/main-model-switch/plan/PLAN.md`
- Measurement: [[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]

## Next actions

State on 2026-11-21: the three tasks are done and committed here, and the independent review is approved (see "Review"). The feature stays at `doing` for the two things below.

1. **Edwin's walk**, [[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus|TST-0123]]: switch the setting to Opus in the running cockpit, start a Claude session in a cockpit terminal, and see the implementer run on Sonnet; then switch back. The cockpit app shows the new settings row after its next start, and a terminal opened before that needs one new shell. [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]] and TST-0094 are reopened with it, because the generated shell changed.
2. **Five fleet repositories** do not have the table of models, because they refuse every commit ([[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass|RISK-0022]], and TASK-0832 in FEAT-0186). There each sub-agent runs on the model its file pins.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> 2 questions
> → Accept:
> 1. Five finished notes (FEAT-0019, FEAT-0027, TASK-0634, TASK-0635, ISS-0312) fail the docs check since yesterday: their exemption from a passing test expired on 2026-11-25. All five wait on one thing, your 13-step walk TST-0011 of live Claude and Codex sessions, which only you can do. You renewed these exemptions once before. What should happen now? → Renew for one week: I set the expiry on all five to 2026-12-03, with the reason that the TST-0011 walk is still owed, and commit. The check goes green and comes back in a week if the walk has not happened.
> 2. Should the A2UI card for the bar get a design note and an ADR in PHASE-047 now? → Scaffold it: The planner writes a design note and a proposed ADR beside ADR-0046. No code is built until you accept the ADR.

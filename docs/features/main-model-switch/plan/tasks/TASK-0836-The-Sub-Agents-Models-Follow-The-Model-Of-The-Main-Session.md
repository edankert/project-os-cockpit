---
type: "[[task]]"
id: TASK-0836
aliases: ["TASK-0836"]
title: "The sub-agents' models follow the model of the main session"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]", "[[TASK-0835-The-Large-Benchmark-Task-Runs-Three-Times-With-Opus-In-Front]]"]
parent: "[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"
effort: ""
due: ""
depends: []
blocks: ["[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
related: ["[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]", "[[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin]]", "[[RISK-0019-The-Transcript-Record-The-Pin-Hook-Reads-Is-Not-A-Documented-Format]]", "[[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass]]"]
tests: ["[[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names]]", "[[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal]]"]
---

# The sub-agents' models follow the model of the main session

With Opus as the main session, a hand-over to the `implementer` runs on Sonnet 5.5; with Fable as the main session it runs on Opus 5.5, as today. The work is in `~/Dev/repos/project-os`, because every file it changes is owned by the template. This repository gets the result through `tools/scripts/sync-project-os.sh`, never by a hand edit.

## Definition of Done

- [x] **The routing table.** `tools/scripts/generate-adapters.py` holds one table beside its model constants: for each main-session model family, the model of each generated sub-agent. The Fable row equals today's pins. The Opus row differs in one cell: `implementer` on Sonnet 5.5. `closer` and `scout` stay on Sonnet 5.5, `planner` and `independent-reviewer` on Opus 5.5.
- [x] **The generated file.** The generator writes the table where the hook can read it (proposed: `.claude/project-os-routing.json`). `python3 tools/scripts/generate-adapters.py --check` reports it current after a run and drifted after a hand edit. The agent files keep today's pins as the default.
- [x] **The main model.** The pin hook (HC-014, `tools/adapters/claude-code/hooks/agent-model-pin.py`, PreToolUse on `Agent|Task`) learns the main session's model in this order: the last main-thread request in the transcript, reading only the tail of the file; else `ANTHROPIC_MODEL`; else `"model"` in `.claude/settings.local.json`, `.claude/settings.json`, `~/.claude/settings.json`; else unknown.
- [x] **The rewrite.** When the table gives this agent a different model from its file's pin and the call passes no `model`, the hook answers `permissionDecision: "allow"` with `updatedInput` holding the whole `tool_input` plus that model.
- [x] **Allow and refuse.** A call that passes the table's model is allowed. A call that passes any other model is refused as today, and the message names the model that applies.
- [x] **No change.** A call made by a sub-agent (`agent_id` in the input), or a main model the hook cannot learn, is handled as today. An unreadable transcript or settings file lets the call through (the hook fails open).
- [x] **The warning.** HC-011 in `tools/adapters/claude-code/plugin/hooks/register.ts` shows no wrong-model warning when `ANTHROPIC_MODEL` is set and the session runs that model.
- [x] **The words.** `tools/instructions/HOOKS.md` restates HC-011 and HC-014; `tools/adapters/claude-code/ADAPTER.md`, "Delegation and model pins", describes the table; each generated agent description that names a model says it follows the table.
- [x] **Tests.** `tools/scripts/test-handover.sh` gains the cases in [[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names|TST-0119]], and the plugin's own test gains the case in [[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal|TST-0120]]. Each new rule is shown to fail when its guard is removed, and the note records which guard and which assertion.
- [x] **One local commit in project-os** by the implementer, then, by the main session, the sync into this repository (`bash tools/scripts/sync-project-os.sh ../project-os`, which regenerates `.claude/`), and the same into the seven fleet repositories that took the last sync, by the method in TASK-0832's Outcome: a clean worktree per repository, a fast-forward, and a check of the executable bit where `core.fileMode=false`. Nothing is pushed.

## Steps

- [x] Read `generate-adapters.py` (the constants near `IMPLEMENTER_MODEL`) and decide the table's shape and the generated file's name.
- [x] Read a real main-session transcript tail to confirm the `api-request` record's fields (`params.model`, `querySource: "repl_main_thread"`) on Claude Code 2.1.330, in and out of Code Mode.
- [x] Settle the family-name question (feature note, open question 3) by one experiment: does `updatedInput` accept `claude-sonnet-5-5`, or only `sonnet`?
- [x] Write the hook change, the plugin change, the contracts and the tests; run `test-handover.sh`, `test-hooks.sh` and `claude plugin test tools/adapters/claude-code/plugin` in project-os.
- [x] Commit in project-os; sync here and in the seven repositories; run `test-handover.sh` here.

## Acceptance checks reopened

- [[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States|TST-0118]] runs the same script; its existing refusal cases must still pass with a Fable main session.
- project-os-dev's TST-0047 asserts the wrong-model warning; its "names a wrong model" step still holds when `ANTHROPIC_MODEL` is not set.

## Outcome

Built on 2026-11-21 in project-os commit `6f6e16d`, which is local and not pushed.

- **The table** is `ROUTING` in `tools/scripts/generate-adapters.py`. Its one differing cell is the constant `OPUS_MAIN_IMPLEMENTER_MODEL`. The generator writes the table to `.claude/project-os-routing.json`, and `--check` reports that file when it has drifted.
- **The hook passes a family name, not a full ID.** The experiment the feature note left open (answer 3) was run: a hook that put `claude-sonnet-5-5` into `updatedInput` had the hand-over refused by the Agent tool's schema check, which accepts only `sonnet`, `opus`, `haiku` or `fable`. So the hook passes `sonnet` and Claude Code picks the version.
- **Where the hook finds the main session's model**, in order: the newest request record of the main thread at the end of the transcript (`querySource` is `repl_main_thread` in an interactive session and `sdk` under `claude -p`); the newest main-thread assistant message; `ANTHROPIC_MODEL`; `"model"` in `.claude/settings.local.json`, `.claude/settings.json` and `~/.claude/settings.json`. It reads at most the last 8 MiB of the transcript. At the first hand-over of a session the request record is there and no assistant message is, which is why the record comes first.
- **A rewritten hand-over is answered `allow`.** That also skips the permission question for that one hand-over.
- **A live check** by the main session, with the committed hook and the generated table in a scratch folder and a stand-in `implementer` pinned to Opus 5.5: with Opus as the main session the stand-in ran on Sonnet 5.5; with Fable it ran on Opus 5.5.
- **Tests**, run by the main session in project-os and again here after the sync: `test-handover.sh` 96 assertions, 0 failures (54 before); `test-hooks.sh` 112 assertions, 0 failures; `generate-adapters.py --check` all 75 artifacts current in project-os. The guard removals are in [[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names|TST-0119]] and [[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal|TST-0120]].
- **No agent description changed.** None of the five generated descriptions names a model, so there was nothing to restate.
- **One test of the plugin's suite failed before this work and is fixed under its own task**, [[TASK-0838-The-Project-Line-Test-For-Another-Plugins-Segment-Passes-Again|TASK-0838]]. The three cases this task added pass.
- **The sync here** brought the template to commit `9589806`, which also holds TASK-0838's two commits. After it: `test-handover.sh` 96 assertions, 0 failures; `test-hooks.sh` 112 assertions, 0 failures; the plugin's suite 40 pass, 0 fail; `generate-adapters.py --check` all 77 artifacts current; `.venv/bin/pytest tests/test_model_pin.py -q` 11 passed. The full Python suite ran after the first sync, at template `6f6e16d`: 2783 passed, 17 skipped.
- **The seven fleet repositories** have the same template commit, each as one local commit made in a clean worktree and fast-forwarded: house `2ab6493d`, man-on-spacehopper `c8d3d4b7`, project-os-bench `fc03f777`, your-applications.com `99c438a1`, your-health `b91e7bc1`, your-trainer `4d518026`, yourtrainer-mcp `6a1f7e9a`. In each, the table is tracked, the hook script is executable, a hand-over naming a wrong model is refused, and a hand-over to the implementer with Opus as the main model gets `model: sonnet`. Nobody's uncommitted file was staged. Nothing is pushed.
- **your-health needed one more line.** Its `.gitignore` ignores everything under `.claude/` except the generated agents and skills, so the new table was invisible to git and the commit check called the generated files stale. The commit there adds `!.claude/project-os-routing.json` beside the two existing exceptions. A repository with the same ignore rule will need the same line.
- **The five repositories that refuse every commit** do not have the table ([[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass|RISK-0022]]). There, each sub-agent runs on the model its file pins, whichever model the main session runs.

## Notes

The table's Opus row is Edwin's choice of 2026-11-21 (card fb04d84b5625 on TASK-0835). The measurement behind it is [[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]].

HC-011 was built under project-os-dev's FEAT-0041. project-os-dev refuses every commit until its validator passes (TASK-0832, Outcome), so this change is recorded here and in the project-os commit, not as a project-os-dev task.

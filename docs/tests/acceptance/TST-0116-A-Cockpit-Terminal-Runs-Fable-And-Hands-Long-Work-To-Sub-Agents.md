---
type: "[[test]]"
id: TST-0116
aliases: ["TST-0116"]
title: "A new cockpit terminal runs Fable, names the implementer for a task in progress, and its worker card shows the cost split"
status: draft
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: acceptance
entrypoint: ""
command: ""
last_verified: ""
covers: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
issues: []
tasks: ["[[TASK-0830-This-Repository-Runs-Fable-In-Front]]", "[[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]"]
area: ""
after: []
---

# A cockpit terminal runs Fable and shows how the cost splits

## Purpose

This check proves that a cockpit terminal in this repository starts Claude on Fable, that the project-os line sends a task in progress to the implementer, and that the worker card shows how much of the session's cost went to sub-agents.

## Setup

- The cockpit app is running a build that includes [[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents|TASK-0831]], and this repository has [[TASK-0830-This-Repository-Runs-Fable-In-Front|TASK-0830]] committed.
- A task at `doing` is in focus in `SNAPSHOT.yaml` (any one).

## Steps

1. In the cockpit, open this repository and start a new terminal.
2. Type `claude` and press Return.
3. Read the start-up lines and the project line above the prompt.
4. In the terminal, run `ls .claude/agents` and `python3 tools/scripts/generate-adapters.py --check` (with `!` in front, or in a second terminal).
5. Ask the session: "Use the scout sub-agent to list the five most recently updated task notes."
6. When it finishes, look at the session's worker card in the right pane.

## Expect

- The session's model is Fable, and the project line shows no wrong-model warning.
- The project-os line added to the first prompt names the `implementer` sub-agent for the task in focus.
- `ls .claude/agents` lists closer.md, implementer.md, independent-reviewer.md, planner.md and scout.md.
- `generate-adapters.py --check` reports nothing drifted.
- The worker card shows one line splitting the cost, in the form "Fable N% · sub-agents M% (Sonnet M%)", and the two shares add up to 100%.

## Not this check

- The hand-over reminder and the refusal of a `model` passed to a pinned agent: tested by `bash tools/scripts/test-hooks.sh` in `~/Dev/repos/project-os`.
- The arithmetic of the split: [[TST-0117-The-Sidecar-Splits-A-Sessions-Cost-By-Model-And-By-Sub-Agent|TST-0117]].
- Whether the set-up saves money: the re-run's reference note ([[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up|TASK-0833]]).

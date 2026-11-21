---
type: "[[test]]"
id: TST-0121
aliases: ["TST-0121"]
title: "The main-model setting is stored, and every cockpit terminal's shell exports the chosen model to the next Claude session"
status: draft
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: unit
entrypoint: "cd desktop && npm run build && node --test tests/main-model.test.mjs tests/terminal-inherited-env.test.mjs"
path: "desktop/tests/main-model.test.mjs"
command: "cd desktop && npm run build && node --test tests/main-model.test.mjs tests/terminal-inherited-env.test.mjs"
covers: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
issues: []
tasks: ["[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The main-model setting reaches the shell of every cockpit terminal

## Purpose

This test proves the cockpit half of the switch: the setting is stored with its three values, and the shell the cockpit generates for its terminals hands the chosen model to the next Claude session, without overriding the person's own choice.

## Procedure

- **The setting:** the default is each project's own setting; Fable and Opus are stored and read back; an unknown stored value reads as the default.
- **The shell text:** with Fable or Opus chosen, the generated shell gives a Claude session started from it `ANTHROPIC_MODEL=fable` or `opus`; with the default it gives none.
- **The person's value is kept:** an `ANTHROPIC_MODEL` already set in the person's own zshrc is not replaced.
- **An open terminal:** after the setting changes, the next session started in a shell generated before the change gets the new value (by the mechanism chosen in the feature note, open question 2).
- **A claude alias of the person's** is not removed.
- **Not inherited:** `inheritedValue` drops an `ANTHROPIC_MODEL` that a cockpit shell supplied, and keeps one the person set (`terminal-inherited-env.test.mjs`).

## Expected results

- Every case passes and the command exits 0.

## Adequacy (who verifies this test?)

- To be filled by the implementer: for the person's-value rule, the open-terminal rule and the inherited-value rule, remove the guard and record which case failed.

---
type: "[[risk]]"
id: RISK-0022
aliases: ["RISK-0022"]
title: "Five fleet repositories do not get the routing table until their own validators pass"
status: open
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
likelihood: high
impact: low
mitigation: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]", "[[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin]]"]
related: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]", "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
---

# Five fleet repositories do not get the routing table until their validators pass

## Description

Five fleet repositories refuse every commit because their own validator fails: project-os-deck, project-os-dev, edankert.com, your-sudoku and obsidian-supernote-sync ([[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin|TASK-0832]], Outcome). They did not take FEAT-0186's template sync, and they will not take [[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session|TASK-0836]]'s either.

In those repositories, with the cockpit set to Opus, the main session runs Opus (the variable still applies), but the old pin hook has no routing table. The implementer therefore runs on Opus 5.5, its file's pin, and the saving Edwin chose is lost there. The old hook also cannot rewrite, so nothing breaks; only the cost differs. project-os-deck still pins `"model": "opus"`.

## Mitigation

- TASK-0832 stays open for these five, and its Outcome says what each needs.
- When a repository's `bash tools/scripts/validate-docs.sh` passes, one sync brings both FEAT-0186's and this feature's template changes.

## Triggers

- The worker card's split line in one of the five repositories shows the implementer on Opus with the cockpit set to Opus.

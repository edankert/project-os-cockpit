---
type: "[[risk]]"
id: RISK-0020
aliases: ["RISK-0020"]
title: "A resumed Claude session keeps the model it was saved with, whatever the cockpit setting says"
status: open
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
likelihood: high
impact: low
mitigation: ["[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
related: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]", "[[RISK-0017-A-Code-Mode-Session-Resumes-Only-With-Code-Mode-On]]"]
---

# A resumed session keeps its saved model, whatever the cockpit setting says

## Description

Claude Code resumes a session on the model its transcript was saved with, regardless of the project's pin; `CLAUDE.md`, "Model routing", already warns about this for the pin. The cockpit's new setting ([[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To|FEAT-0187]]) has the same gap. A session saved on Fable and resumed after Edwin switched the cockpit to Opus still runs Fable, and costs what Fable in front costs.

The pin hook follows the model the session actually runs, so the sub-agents stay consistent with it: a resumed Fable session hands the implementer to Opus, as the Fable row says. What goes wrong is only what Edwin expects, not what the routing does.

## Mitigation

- The project-os line names the session's model. The wrong-model warning does not help here: a resumed Fable session in a repository pinned to Fable honours the pin, so it shows none.
- `CLAUDE.md`, "Model routing", says it in the switching text: check with `/model` after resuming, or start a fresh session.
- The walked check (TST-0123) starts fresh sessions only, and says so.

## Triggers

- A resumed session in a cockpit terminal names Fable after the setting was switched to Opus, or the other way round.
- The worker card's split line shows the implementer on Opus with the cockpit set to Opus.

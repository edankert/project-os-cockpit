---
type: "[[risk]]"
id: RISK-0021
aliases: ["RISK-0021"]
title: "The cockpit's model setting also reaches folders opened in a cockpit terminal that are not projects"
status: open
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
likelihood: medium
impact: low
mitigation: ["[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
related: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
---

# The cockpit's model setting also reaches folders that are not projects

## Description

With Fable or Opus chosen, the cockpit's shell exports `ANTHROPIC_MODEL` for the whole terminal ([[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus|TASK-0837]]). A person who `cd`s to a folder that is not a project-os project, such as `~/Notes` or a scratch folder, and starts `claude` there gets the chosen model too. Because `ANTHROPIC_MODEL` beats the folder's own `.claude/settings.json` pin, a folder pinned to a cheaper model (Haiku, say) would run Fable or Opus instead.

In such a folder there is no routing table, so no hand-over is rewritten. The cost is only the main session's.

## Mitigation

- The default is each project's own setting, which exports nothing.
- The setting's line in the cockpit says that it applies to every Claude session started in a cockpit terminal, project or not.
- A value the person exports themselves, for example in a folder's own shell setup, is kept.

## Triggers

- A Claude session in a non-project folder in a cockpit terminal runs Fable or Opus although that folder pins another model.

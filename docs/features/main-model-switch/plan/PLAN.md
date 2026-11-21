---
type: "[[plan]]"
title: "Plan: one cockpit setting chooses Fable or Opus in front"
status: active
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
implements: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
related: ["[[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]", "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
---

# Plan: one cockpit setting chooses Fable or Opus in front

## Delivery sequence

1. **[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session|TASK-0836]], upstream in `~/Dev/repos/project-os`.** The generator writes the routing table as a generated file; the pin hook (HC-014) learns the main session's model and rewrites or refuses a hand-over by the table; the wrong-model warning (HC-011) stays quiet for a model chosen with `ANTHROPIC_MODEL`. HOOKS.md, ADAPTER.md and the generated agent descriptions say so. One local commit in project-os, then the sync into this repository and the seven fleet repositories that took the last sync.
2. **[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus|TASK-0837]], here.** The cockpit setting (Fable, Opus, or each project's own setting), shown beside the existing settings; the generated shell exports the chosen model to the next Claude session in every cockpit terminal, open ones included; the strip above the terminal agrees with the plugin's new rule; `CLAUDE.md` "Model routing" gets a column per main model; the capability register gets its row.
3. **The walk.** Edwin walks [[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus|TST-0123]] once both tasks are in and the app has been restarted.

## Dependencies

- **Hard:** TASK-0837's acceptance needs TASK-0836 synced into this repository, because the implementer moves to Sonnet only through the upstream hook. TASK-0837's code (the setting and the shell) can be written before that.
- **Hard:** the strip's rule in `model_pin.py` copies the plugin's rule, so TASK-0836's plugin change lands first or in the same session.
- **Soft:** the walk needs the cockpit app restarted once, because the built desktop files change while it runs.
- **Outside this repository:** project-os commits are local and are not pushed. Five fleet repositories refuse every commit (TASK-0832, Outcome) and wait ([[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass|RISK-0022]]).

## Open questions

The three in the feature note, "Open questions": how the strip learns the chosen model, how an open terminal picks up a changed setting, and whether the rewrite passes a family name or a full model ID.

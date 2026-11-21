---
type: "[[change]]"
id: CHG-20261121-A-Sub-Agents-Model-Follows-The-Model-Of-The-Main-Session
title: "With Opus as the main session the implementer sub-agent runs on Sonnet 5.5, and the project line joins another plugin's text again"
status: merged
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
commit: ""
pr: ""
impacts: [".claude/project-os-routing.json", "tools/adapters/claude-code/hooks/agent-model-pin.py", "tools/adapters/claude-code/hooks/agent-model-pin.sh", "tools/adapters/claude-code/plugin/hooks/register.ts", "tools/adapters/claude-code/ADAPTER.md", "tools/instructions/HOOKS.md", "tools/instructions/SYNCING.md", "tools/scripts/generate-adapters.py", "tools/scripts/test-handover.sh"]
platforms: []
issues: []
features: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]", "[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]", "[[TASK-0838-The-Project-Line-Test-For-Another-Plugins-Segment-Passes-Again]]", "[[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names]]", "[[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal]]", "[[RISK-0019-The-Transcript-Record-The-Pin-Hook-Reads-Is-Not-A-Documented-Format]]", "[[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass]]"]
---

# A sub-agent's model follows the model of the main session

## Summary

When the Claude session you talk to runs Opus, a hand-over to the `implementer` sub-agent now runs on Sonnet 5.5. When it runs Fable, nothing changes: the implementer runs on Opus 5.5. Nobody passes a model on the hand-over; a hook adds it. You chose this on 2026-11-21 on card fb04d84b5625, after six measured runs in which Opus with a Sonnet implementer cost $2.49 a run against $6.25 with Fable as the main session ([[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]). The cockpit setting that makes Opus the main session is the other half of FEAT-0187 and has its own change note.

A second, smaller change came with it. In a terminal outside the cockpit, the project line above the Claude prompt again ends with a short text another plugin draws there. That had stopped working with Claude Code 2.1.330.

## What changed

- **A table of models.** `.claude/project-os-routing.json` is a new generated file. It has one row for a Fable main session and one for an Opus main session, and each row names the model of the five sub-agents. The rows differ in one cell: the implementer. project-os generates the file (`ROUTING` in `tools/scripts/generate-adapters.py`), so it is edited there.
- **The hook that guards a hand-over now also sets its model** (HC-014, `agent-model-pin.py`). It learns which model the main session runs, looks up the row, and adds `model: sonnet` to a hand-over to the implementer when the main session runs Opus. A hand-over that names the model in the table is let through. One that names any other model is refused, and the message names the model that applies.
- **Where the hook learns the main session's model**, in order: the end of the session's transcript, then `ANTHROPIC_MODEL`, then `"model"` in `.claude/settings.local.json`, `.claude/settings.json` and `~/.claude/settings.json`. When none of these gives a model, each sub-agent runs on the model its own file pins, as before.
- **The wrong-model warning of the project-os plugin** stays quiet when `ANTHROPIC_MODEL` is set and the session runs that model. The person chose that model for the terminal, so there is nothing to warn about.
- **The project line** ([[TASK-0838-The-Project-Line-Test-For-Another-Plugins-Segment-Passes-Again|TASK-0838]]). Claude Code 2.1.330 gives each plugin a row of its own above the prompt, so the project-os plugin no longer found another plugin's text beneath its own. It now takes such a text from the band's list of rows and draws it at the end of its line. A text with a button in it keeps its own row.

All of it comes from the project-os template, commits `6f6e16d`, `0f3176b` and `9589806` there, all local.

## What you may notice

- With Opus as the main session, a hand-over that names `model: opus` for the implementer is refused. Leave `model` off the call, as before.
- The change to the hook works from the next hand-over, also in a session that is already open, because the hook is a script read on each call. The plugin's two changes need a new session.
- A hand-over the hook rewrites is answered "allow", so Claude Code does not ask for permission for that one hand-over.
- The hook reads a record in the transcript whose format Claude Code does not document ([[RISK-0019-The-Transcript-Record-The-Pin-Hook-Reads-Is-Not-A-Documented-Format|RISK-0019]]). If the format changes, the hook falls back to `ANTHROPIC_MODEL` and the settings files.
- A cockpit terminal draws no project line, so the second change shows only in a terminal outside the cockpit.

## Impact

- **Fleet.** Seven other repositories have the same template commit, each as one local commit: house, man-on-spacehopper, project-os-bench, your-applications.com, your-health, your-trainer and yourtrainer-mcp. In your-health the commit also adds one line to `.gitignore`, so that git sees the new generated file. Five repositories refuse every commit and do not have the table ([[RISK-0022-Five-Fleet-Repositories-Do-Not-Get-The-Routing-Table-Until-Their-Validators-Pass|RISK-0022]]). Nothing is pushed.
- **Capability register**: no row. Nothing a person does or sees through the cockpit's shell, sidecar or CLI changed in this half.
- **`CLAUDE.md`**: the "Model routing" section is rewritten with the cockpit setting, in that change's commit.

## Verification

- [[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names|TST-0119]], `bash tools/scripts/test-handover.sh`: 96 assertions, 0 failures (54 before).
- [[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal|TST-0120]], `command claude plugin test tools/adapters/claude-code/plugin`: 40 pass, 0 fail. Before this work it was 32 pass, 1 fail.
- `bash tools/scripts/test-hooks.sh`: 112 assertions, 0 failures. `python3 tools/scripts/generate-adapters.py --check`: all 77 artifacts current.
- A live run in a scratch folder, 2026-11-21, with the committed hook, the generated table and a stand-in implementer pinned to Opus 5.5: with Opus as the main session the stand-in ran on Sonnet 5.5; with Fable it ran on Opus 5.5.
- The project line was looked at in a real terminal, in a scratch worktree of project-os: alone, with a second plugin's text, and with a second plugin's button.
- In each of the seven repositories the hook refused a hand-over naming a wrong model, and gave the implementer `model: sonnet` when `ANTHROPIC_MODEL` was `opus`.

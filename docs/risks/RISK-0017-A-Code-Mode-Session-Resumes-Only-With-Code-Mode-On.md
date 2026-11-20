---
type: "[[risk]]"
id: RISK-0017
aliases: ["RISK-0017"]
title: "A Claude session started in a cockpit terminal is in Code Mode, which is experimental, and can be resumed only with Code Mode on"
status: open
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"]
likelihood: medium
impact: low
mitigation: ["[[TASK-0824-The-Terminal-Shell-Turns-On-Code-Mode-Unless-You-Turned-It-Off]]"]
related: ["[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"]
---

# A Code Mode session resumes only with Code Mode on

## Description

FEAT-0185 turns on `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` in cockpit terminals. Claude Code says, at the start of such a session, that "this session can be resumed only with Code Mode on".

What a person would notice:

- `claude --resume` of a cockpit session from a plain terminal, where the variable is not set, does not resume it.
- Code Mode is experimental. A Claude Code release can change how it behaves, or remove it, and every cockpit session changes with it.
- In auto mode a Code Mode session can ask for permission where a session without it would not: in the measurement it asked three times to overwrite a note.

## Mitigation

- The variable is set only in the cockpit's own shell, and only when `~/.zshrc` has not set it. `export CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=0` there turns it off for every cockpit terminal; `COCKPIT_NO_INSTRUMENT=1` turns off everything the cockpit adds.
- To resume a cockpit session from another terminal, start Claude there with `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1 claude --resume`.
- A permission prompt from a cockpit terminal reaches the bar (FEAT-0159).
- On Edwin's Mac, since 2026-11-20, `~/.zshrc` exports `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1` for every terminal (his answer in FEAT-0185, Decision record), so any session resumes from any terminal there. The hazard remains for a terminal or machine without that line.

## Review

Close this risk when Code Mode leaves its experimental state, or when the cockpit stops setting the variable.

---
type: "[[task]]"
id: TASK-0765
aliases: ["TASK-0765"]
title: "A live test decides whether refusing Claude Code's question dialog from a hook makes the agent ask again"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D4 ('turn it into a card'; it needs a live test first)"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]"]
related: []
tests: []
---

# A live test decides whether refusing Claude Code's question dialog from a hook makes the agent ask again

Edwin chose to turn Claude Code's question dialog into a card (D4), after a live test. The risk is that an agent whose dialog is refused tries the dialog again, or asks in plain text. This task runs that test before any plugin code is written.

## Definition of Done
- [ ] In a scratch project with a cockpit terminal, a PreToolUse hook refuses `AskUserQuestion` with a reason: the question was filed as a card, and the answer comes as the next prompt.
- [ ] Five runs, each with a prompt that makes Claude ask. For each run, record what the agent did next: ended its turn, called the dialog again, or asked in text.
- [ ] The result and the Claude Code version are written into FEAT-0173's Findings, with a recommendation: build TASK-0766, or drop it and rely on the reminder (TASK-0767).
- [ ] If the recommendation is to drop it, Edwin decides, because D4 was his.

## Files it touches
- None in this repo's code. A throwaway project's `.claude/settings.local.json` for the hook; no fleet repo is changed.

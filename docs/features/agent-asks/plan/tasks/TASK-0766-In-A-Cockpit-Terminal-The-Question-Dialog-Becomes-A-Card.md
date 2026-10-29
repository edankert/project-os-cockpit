---
type: "[[task]]"
id: TASK-0766
aliases: ["TASK-0766"]
title: "In a cockpit terminal, Claude Code's question dialog becomes a card"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D4"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0765-A-Live-Test-Decides-Whether-Refusing-The-Question-Dialog-Works]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]"]
blocks: ["[[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder]]"]
related: []
tests: []
---

# In a cockpit terminal, Claude Code's question dialog becomes a card

In a cockpit terminal, the plugin refuses Claude Code's question dialog and files its questions and options as one card. The agent's next prompt carries Edwin's answer. Build this only if TASK-0765 says the refusal works.

## Definition of Done
- [ ] In a cockpit terminal, the plugin refuses `AskUserQuestion`, files its questions and options as one card, and tells the agent the answer will come as its next prompt.
- [ ] The card names a note. The dialog names none, so the plugin uses the note the session last focused (`cockpit focus`), and failing that the snapshot's focus item, and the card says the note was inferred. If neither exists, the dialog is let through. (Assumption: FEAT-0173 open question 3.)
- [ ] Outside a cockpit terminal nothing changes.
- [ ] Edwin's answer arrives as the agent's next prompt, through TASK-0764's path.
- [ ] `desktop/plugin/claude-code/tests/ask-dialog.test.ts` covers each line.

## Files it touches
- `desktop/plugin/claude-code/hooks/register.ts`: the PreToolUse path. `PERSON_ONLY` names `AskUserQuestion` today.
- `desktop/plugin/claude-code/tests/ask-dialog.test.ts` (new).
- No sidecar change expected: the plugin posts to `POST /api/cockpit/cards`.

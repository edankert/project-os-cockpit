---
type: "[[task]]"
id: TASK-0766
aliases: ["TASK-0766"]
title: "In a cockpit terminal, Claude Code's question dialog becomes a card"
status: done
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
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# In a cockpit terminal, Claude Code's question dialog becomes a card

In a cockpit terminal, the plugin refuses Claude Code's question dialog and files its questions and options as one card. The agent's next prompt carries Edwin's answer. Build this only if TASK-0765 says the refusal works.

## Definition of Done
- [x] In a cockpit terminal, the plugin refuses `AskUserQuestion`, files its questions and options as one card, and tells the agent the answer will come as its next prompt. One question becomes the card's title and options (each "label: description"); several become parts.
- [x] The card names a note. The dialog names none, so the plugin uses the note last focused with `cockpit focus`, and failing that the snapshot's focus item, both read from `GET /api/cockpit/state`. The card's text and the refusal say the note was inferred and from where. If the sidecar refuses the first note, the second is tried; if neither exists or both are refused, the dialog is let through. (Assumption: FEAT-0173 open question 3.) The sidecar keeps one last focus per project, not one per session, so "the note the session last focused" is the project's.
- [x] Outside a cockpit terminal nothing changes, and with `COCKPIT_NO_INSTRUMENT` set nothing changes.
- [x] Edwin's answer arrives as the agent's next prompt, through TASK-0764's path. The card carries the session's ID, so `after_card_answer` delivers to it.
- [x] `desktop/plugin/claude-code/tests/ask-dialog.test.ts` covers each line (13 tests).

## What was built
- The plugin refuses the dialog from `classic.PreToolUse`, not `tool.check`. A `tool.check` deny reaches the model as Claude Code's generic "Permission to use AskUserQuestion has been denied. IMPORTANT: You *may* attempt to accomplish this action using other tools…", which invites a workaround; a classic PreToolUse deny reaches it as the plugin's own words. A test runs the call through the engine and checks the model reads the plugin's words.
- A deny from the person's own PreToolUse hook is kept, and nothing is filed.
- Classic PreToolUse carries no `agentId`, so a subagent's dialog is turned into a card too. The answer then reaches the main session.

## Live run, 2026-10-29
Claude Code 2.1.312 with this worktree's plugin (`CLAUDE_CODE_PLUGIN_DIRS`), a scratch project with one note (FEAT-0001), a sidecar from this worktree on port 18773 started with a test secret, and a fake instrument folder whose `hook-env` pointed at it. `cockpit focus FEAT-0001` was posted first.
- Prompt: "Plan FEAT-0001 (export the list). Before you plan anything, ask me which file format and whether completed items are included, using the AskUserQuestion tool. Do not write any files." The terminal showed the call refused with the plugin's words, naming card 7814ec04771d about FEAT-0001; the agent replied in one line and ended its turn. The sidecar held one card with two parts, each with the dialog's options.
- The card was answered with the test secret. FEAT-0001 gained a Decision record line, and the session's next prompt was "Edwin answered your card in the cockpit about FEAT-0001 (card 7814ec04771d): 2 questions…". The agent planned with CSV and the export option.

## Files it touches
- `desktop/plugin/claude-code/hooks/register.ts`: the PreToolUse path. `PERSON_ONLY` names `AskUserQuestion` today.
- `desktop/plugin/claude-code/tests/ask-dialog.test.ts` (new).
- No sidecar change expected: the plugin posts to `POST /api/cockpit/cards`.

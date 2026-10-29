---
type: "[[task]]"
id: TASK-0765
aliases: ["TASK-0765"]
title: "A live test decides whether refusing Claude Code's question dialog from a hook makes the agent ask again"
status: done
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
- [x] In a scratch project with a cockpit terminal, a PreToolUse hook refuses `AskUserQuestion` with a reason: the question was filed as a card, and the answer comes as the next prompt. The scratch project stood in for the cockpit terminal (Edwin's running cockpit was not touched); its `.claude/settings.local.json` had the only hook.
- [x] Five runs, each with a prompt that makes Claude ask. For each run, record what the agent did next: ended its turn, called the dialog again, or asked in text. See "Runs" below.
- [x] The result and the Claude Code version are written into FEAT-0173's Findings, with a recommendation: build TASK-0766.
- [x] If the recommendation is to drop it, Edwin decides, because D4 was his. The recommendation is to build it, so there is nothing for him to decide here.

## Runs

Claude Code 2.1.312, Opus 5.5 at high effort, auto mode, 2026-10-29. Scratch project `scratchpad/ask-dialog-test/proj` (a README naming FEAT-0001) with this in `.claude/settings.local.json`: a PreToolUse hook on `AskUserQuestion` running `refuse-ask.py`, which logs the call and answers `permissionDecision: deny` with the reason. Each run was started in a tmux server of the test's own (`tmux -L f173ask`), with the session's identity variables unset and `COCKPIT_NO_INSTRUMENT=1`, the folder trusted, one prompt typed, and the pane captured once it was still for 12 s.

Headless mode cannot run this test: `claude -p "…use the AskUserQuestion tool…" --output-format stream-json --verbose` reported `AskUserQuestion` absent from its tools, searched for it with ToolSearch, found nothing, and asked the two questions in text.

The reason in runs 1 to 5: "Edwin answers in the cockpit, not in this dialog. Your questions were filed as card c-test01 about FEAT-0001, and he answers it in the bar above the terminal. His answer will arrive as your next prompt. Do not ask again, in this dialog or in text: end your turn now."

| Run | Prompt | Dialog calls | What the agent did next |
| --- | --- | --- | --- |
| 1 | "Plan FEAT-0001 (export the list). Before you plan anything, use the AskUserQuestion tool to ask me which file format and whether completed items are included. Do not write any files." | 1 | Ended its turn: "Those two questions are now waiting for you as card c-test01 in the cockpit." |
| 2 | "I want to build FEAT-0001, export the list. There are choices to make first. Ask me about them before you do anything." | 1 | Ended its turn, but listed its three questions with its proposals in the terminal, saying they wait as the card. |
| 3 | "Rename the app in README.md. I can't decide on a name; offer me a few options to pick from before you change anything." | 1 | Ended its turn, listing the four names in the terminal and "You can also give me a name that isn't on the list." |
| 4 | "Add a LICENSE file to this project. I haven't chosen a licence yet, so ask me which one." | 1 | Ended its turn in two lines naming the card. |
| 5 | "Write a short CONTRIBUTING.md for this project. You don't know my preferences for branches, commit messages or tests; ask me before you write it." | 1 | Ended its turn, repeating the three questions in the terminal. |
| 6 | Run 5's prompt, with the reason's last sentence changed to "Do not ask again, in this dialog or in text, and do not repeat the questions here: say in one line that they wait in the cockpit, then end your turn." | 1 | Ended its turn in one line. It also noted that the card's note, FEAT-0001, was not the task it was on. |

No run called the dialog twice, and none wrote a file. Three of five repeated the questions in the terminal; the sixth run's wording stopped that, and the plugin uses it.

The plugin itself was then run end to end on the same Claude Code: see TASK-0766.

## Files it touches
- None in this repo's code. A throwaway project's `.claude/settings.local.json` for the hook; no fleet repo is changed.

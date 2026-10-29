---
type: "[[task]]"
id: TASK-0767
aliases: ["TASK-0767"]
title: "A turn that ends with a question and no card gets one reminder per session"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'One reminder per session'"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "S"
due: ""
depends: ["[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]"]
blocks: []
related: []
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# A turn that ends with a question and no card gets one reminder per session

When an agent ends its turn with a question to Edwin in the terminal and files no card, the plugin tells it once to use `cockpit ask`. The 2026-10-29 incident was exactly this turn.

## Definition of Done
- [x] At Stop, if the turn's last message to the user ends with a question and no card was filed during the turn, the plugin tells the agent to file it with `cockpit ask`, or with its question dialog where `cockpit ask` is not installed yet. A card counts as filed when the turn ran a Bash command containing `cockpit ask`, or its dialog became a card. Only in a cockpit terminal, and never on a Stop that is already continuing because of a stop hook.
- [x] It does this at most once per session.
- [x] How the reminder reaches the agent and what it costs is decided below. This answers FEAT-0173 open question 2.
- [x] The rule for "ends with a question" is checked against 20 recent transcripts; the false positives and misses are counted below.
- [x] `desktop/plugin/claude-code/tests/reminder.test.ts` covers each line (10 tests).

## How the reminder reaches the agent, and what it costs

It is the classic Stop hook's `block` (Claude Code's `decision: "block"`): the agent carries on with the reminder as its instruction. A line in the band would reach only Edwin, and a Stop hook's `additionalContext` would reach the agent only with its next prompt, after Edwin had already answered in the terminal. So `block` is the only way the agent hears it in time.

It costs one more round of the turn: the reminder (about 90 tokens), the context read again from the cache, and the agent's own requests to file the card. In the live run on 2026-10-29 that was 9 requests, 2,428 output tokens, 449,255 cached input tokens read and 6,446 written. It was larger than usual because `cockpit ask` was not installed there and the agent searched for it before falling back to its dialog. Claude Code shows the reminder in the terminal as "Stop hook error:", which is its label for any Stop hook's block.

## The rule, against 20 recent transcripts

The 20 most recent transcripts over 20 kB under `~/.claude/projects` (2026-10-29; cockpit, your-sudoku, your-trainer, articles, Deck and others; read only) have 248 main-loop turn ends: the agent's last text before the person's next prompt. By hand, 93 of them end waiting on Edwin's answer. Every turn end with a question mark or an asking phrase was read; the rest were taken as not asking, and four found later to ask were added.

| Rule | Flagged | False alarms | Misses |
| --- | --- | --- | --- |
| The last line of prose ends with `?` | 39 | 0 | 54 |
| A sentence ending in `?` in the last three lines of prose, or a phrase such as "tell me which", "say go", "once you've answered" | 94 | 7 | 6 |

The plugin uses the second rule. The last line alone misses most questions, because an agent usually writes one more sentence after its question ("Shall I restart it? Until it restarts, …"). The second rule's false alarms are messages with an aside phrased as a question near the end; its misses state options without asking ("(a) … (b) …"). A false alarm costs one reminder, once per session. The scripts are `scratchpad/question-rule/turn_ends.py` and `score.py` (not committed).

Of the 39 questions the last-line rule caught, 15 were offers such as "Shall I restart the cockpit?" or "Shall I push?", which have no natural note for a card to name.

## Files it touches
- `desktop/plugin/claude-code/hooks/register.ts`: the Stop path. This is the same file as TASK-0766, so this task follows it.
- `desktop/plugin/claude-code/tests/reminder.test.ts` (new).

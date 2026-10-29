---
type: "[[task]]"
id: TASK-0767
aliases: ["TASK-0767"]
title: "A turn that ends with a question and no card gets one reminder per session"
status: backlog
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
tests: []
---

# A turn that ends with a question and no card gets one reminder per session

When an agent ends its turn with a question to Edwin in the terminal and files no card, the plugin tells it once to use `cockpit ask`. The 2026-10-29 incident was exactly this turn.

## Definition of Done
- [ ] At Stop, if the turn's last message to the user ends with a question and no card was filed during the turn, the plugin tells the agent to file it with `cockpit ask`.
- [ ] It does this at most once per session.
- [ ] How the reminder reaches the agent (a hook response, or a line in the band) and what it costs in tokens is decided and written here. This answers FEAT-0173 open question 2.
- [ ] The rule for "ends with a question" is checked against 20 recent transcripts; the false positives and misses are counted here.
- [ ] `desktop/plugin/claude-code/tests/reminder.test.ts` covers each line.

## Files it touches
- `desktop/plugin/claude-code/hooks/register.ts`: the Stop path. This is the same file as TASK-0766, so this task follows it.
- `desktop/plugin/claude-code/tests/reminder.test.ts` (new).

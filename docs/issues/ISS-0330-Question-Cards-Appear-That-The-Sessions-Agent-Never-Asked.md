---
type: "[[issue]]"
id: ISS-0330
aliases: ["ISS-0330"]
title: "Question cards appear under a session's name that its agent never asked"
status: triage
phase: ""
owner: user:edwin
created: 2026-10-30
updated: 2026-10-30
source: ["Seen in the bar on 2026-10-30, Claude session 7e18a372-3387-4104-85ad-8d1e14b5dc12"]
reported_by: agent
question: "Which part of Claude Code asks these dialogs, and does its call carry an agentId the plugin can read?"
severity: medium
component: plugin
parent: ""
related: ["[[FEAT-0173]]", "[[TASK-0766]]", "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
tests: []
---

# Question cards appear that the session's agent never asked

**Between 12:51 and 12:56 UTC on 2026-10-30, five question cards were filed in the bar under one Claude session, and that session's agent asked none of them.** Edwin's bar filled with near-copies of one question, and one card, 67e719176f8d, asked "Which suggestion should go in the prompt box?", with "No suggestion: Leave the prompt box empty" as an option.

## What was seen

- Cards 62491ff16b48 (12:51:58), 5618b043b8c6 (12:53:14), b8ce52b5743a (12:54:19), 713949bff277 (12:55:38) and 67e719176f8d (12:56:36). Each is marked `asked_with: AskUserQuestion` and carries the session's id.
- The session's transcript has no AskUserQuestion call from the agent in that window. The newest card's text first appears in the transcript when the agent read the card back from the sidecar.
- The session was running under a `/goal` whose stop check fired after every turn, about once a minute, because the goal waited on Edwin. The cards arrived at about the same rate.

## What is known about the cause

The plugin's `classic.PreToolUse` hook in `desktop/plugin/claude-code/hooks/register.ts` turns every AskUserQuestion call into a card (`cardable`, `dialogToCard`, TASK-0766). It cannot tell the main conversation's call from one made by another loop in the same session. The engine's types (Claude Code 2.1.312) say that `classic.PreToolUse` receives only the tool call (`ToolCallEnvelope`), while `tool.call` also carries `agentId`, "absent on the main loop", and the engine's own forks "carry ids no list names".

So the likely cause is a background loop in the session, such as the prompt suggestion or the goal's stop check, calling AskUserQuestion. That is not verified: neither the sidecar nor the transcript keeps the asking call.

## A likely fix, once verified

The plugin's `tool.call` hook notes the `tool_use_id` of any AskUserQuestion call that has an `agentId`, and the dialog hook files no card for it. An answer to a card is delivered as the main session's next prompt, so a card from another loop is wrong in any case. First, log one such call's `agentId` to confirm it is set.

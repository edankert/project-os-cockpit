---
type: "[[issue]]"
id: ISS-0333
aliases: ["ISS-0333"]
title: "A helper agent that never sends a stop message stays on its worker card as still working, for days"
status: triage
phase:
owner: user:edwin
created: 2026-12-17
updated: 2026-12-17
source: ["Edwin, in a supernote-tone-fill session, 2026-12-17: 'file the cockpit issue for the stuck worker cards'"]
reported_by: user:edwin
question: ""
severity: medium
component: cockpit-server
parent: ""
related: ["[[ISS-0328]]", "[[TASK-0750]]", "[[TASK-0732]]"]
tests: []
---

# A helper agent that never sends a stop message stays on its worker card as still working, for days

## Problem

**Worker cards keep showing helper agents as still working days after they finished.** On 2026-12-17, 36 such helpers were listed across 10 projects, started between 2026-11-20 and 2026-12-16. Their transcripts had been untouched for 1 to 27 days. Most were `web-fetch` helpers: 13 in supernote-perspective-guides, 6 in supernote-tone-fill and one each in six more projects. The rest were 8 workflow sub-agents in project-os-workshop, 2 `general-purpose` agents in your-health and 1 `implementer` in man-on-spacehopper.

The cockpit lists a helper in two ways. One is its `SubagentStart` message. The other is any tool call that carries the helper's `agent_id`; `_adopt_agent_locked` lists it then (ISS-0328). Only a `SubagentStop` message takes a helper off the list. A helper that Claude Code never sends a stop for stays on the list for as long as its session runs. A waiting session can run for weeks (TASK-0732).

> [!quote] As reported — 2026-12-17 (user:edwin)
> file the cockpit issue for the stuck worker cards

## Repro

1. In a Claude Code session in a project the cockpit has open, run one `web-fetch` helper, for example "Fetch https://example.com and reply with the page title only."
2. When it has finished, read `GET /api/cockpit/hook-log` and `GET /api/cockpit/sessions` on that project's sidecar.

## Expected

The helper's card leaves the worker list, or shows as done, once the helper has finished.

## Actual

On 2026-12-17 at 11:10 UTC, in supernote-tone-fill, helper `a345c32bff8a19641` (`web-fetch`) finished in about a second. The hook log holds one `PreToolUse` and two `PostToolUse` messages carrying its `agent_id`. It holds no `SubagentStart` and no `SubagentStop` for it. The sessions list still showed it as at work, with no done mark.

That session was in Claude Code's code mode, where helpers are started from a script. The other nine projects' sessions show the same leftovers. Whether they ran in code mode is not known.

## Evidence

- In the same session, the cockpit did receive `SubagentStop` messages. In the hook log from 11:05 to 11:10 UTC, the only two had no agent type and no transcript; those are the stops Claude Code sends for agents nobody started (TASK-0750). Implementer and reviewer cards from earlier in that session had cleared.
- The leftovers were cleared on 2026-12-17 by posting a `SubagentStop` for each one to its sidecar's `/api/agent-hook`. A post without `_cockpit_plugin: true` comes back `{"duplicate": true}` and is dropped, because the cockpit's plugin has claimed the session. A manual cleanup has to carry that mark.
- `agent_hooks.py`: `_adopt_agent_locked` lists a helper from a tool call. The `SubagentStop` branch of `_track_work_locked` is the only code that removes one.

## Next Actions

- [ ] Find out which helpers Claude Code starts without a `SubagentStart` and `SubagentStop`: `web-fetch`, workflow sub-agents, any helper started from a code-mode script, or others.
- [ ] Take a helper off the list by another signal as well. Candidates: the parent's tool call that started it closing (its result names the `agentId` and says `completed`); the helper's transcript going quiet; or no open call and no message from it for some minutes.
- [ ] A test with an adopted helper that never gets a stop message, showing that its card goes once one of those signals arrives.

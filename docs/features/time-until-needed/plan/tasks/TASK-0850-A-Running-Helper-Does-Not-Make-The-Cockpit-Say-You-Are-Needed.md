---
type: "[[task]]"
id: TASK-0850
aliases: ["TASK-0850"]
title: "While a helper works after the turn has ended, the cockpit neither turns the project amber nor notifies you"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: 'build the three fixes, new wording and the free-for line'"]
parent: "[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"
effort: "M"
due: ""
depends: ["[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]"]
blocks: []
related: ["[[project-os-dev#FEAT-0046-You-Can-Talk-To-The-Main-Session-At-Any-Time-While-Helpers-Work]]"]
tests: ["[[TST-0129-A-Running-Helper-Does-Not-Call-You]]"]
---

# A running helper does not make the cockpit say you are needed

When main hands work to a helper and ends its turn, the project's dot turns amber and macOS notifies Edwin that the agent waits for him. He is not needed: the helper wakes main when it is done. In one project-os-dev job on 2026-12-29, three of four turn endings were like this. [[project-os-dev#FEAT-0046-You-Can-Talk-To-The-Main-Session-At-Any-Time-While-Helpers-Work|FEAT-0046]] makes it the normal way of working.

> [!quote] Edwin, 2026-12-29, after the review of FEAT-0189
> build the three fixes, new wording and the free-for line

## The cause

A `Stop` event sets the session's state to `waiting` (`agent_hooks.py`). The sidecar writes that to `.cockpit/agent-state.json`. `maybeNotifyWaiting` in `desktop/src/ipc/agent-state-poller.ts` notifies on every step into `waiting`, and the renderer colours the dot from the same state. Nothing in the cockpit reads the `background_tasks` list that Claude Code's Stop input carries. Main's card guesses that a helper runs from an open estimate, so with no estimate it says "Waiting for you".

## Decisions

- **The state stays `waiting`; a new field says a helper runs.** The prompt queue delivers on `waiting`, and main is free to take a prompt while helpers work. A new state value would stop that.
- **Only a helper counts**: a sub-agent, or a workflow of sub-agents. A background shell command does not. A development server never ends, so counting it would silence the notification for good, and a missed call is worse than a false one. This is the rule FEAT-0046 uses for the close-out check.
- **Main can still say that you are needed while helpers run.** `ESTIMATES.md` tells it to run `estimate.py --finish` first. An estimate finished during the turn that just ended means Edwin is needed now, whatever runs.
- **An open question also means needed now.** If the cockpit plugin's own check for a turn that ends in a question (`desktop/plugin/claude-code/`, the ask reminder) can be reused, use it. A card filed with `cockpit ask` keeps calling him as it does today.

## Definition of Done

- [x] The sidecar reads `background_tasks` from the Stop event and serves on the session, and in `.cockpit/agent-state.json`, that a helper still runs. First check that the field reaches the sidecar through both ways a hook arrives (the cockpit plugin and the installed command hook), and fix the way that drops it. A missing field means no helper.
- [x] The field clears at the next event that shows main at work, at the next Stop with no helper, and when the session ends.
- [x] No macOS notification when a turn ends while a helper runs. One notification when the last helper is done and main's own turn has ended.
- [x] In that state the project's dot, the project's rail square, its place in the list and its text all say it is working, not that it waits. No "turn finished — review" row.
- [x] Main's card reads "Working in the background" from this field, with or without an estimate. An open estimate with a command still running keeps its present behaviour.
- [x] A permission prompt, `needs-input`, an estimate finished during the turn, and a turn that ends in a question all still call Edwin while a helper runs.
- [x] The prompt queue still delivers in that state. A test holds it.
- [x] Tests for each line above, in [[TST-0129-A-Running-Helper-Does-Not-Call-You|TST-0129]].

## Notes

- `background_tasks`: a task counts as running unless its `status` is `completed`, `failed`, `killed`, `stopped` or `cancelled` (`stillRunning` in `tools/adapters/claude-code/plugin/hooks/register.ts`, a template file: read it, do not edit it). For which `type` values are helpers, project-os `1da37df` has the close-out check's rule.
- The sidecar's own list of running agents is not a safe source: an agent that never sends a stop stays on it for days (ISS-0333).

## Outcome

Built 2026-12-29. The state stays `waiting` and a `helper_running` flag says you are not needed. Both hook paths already pass the whole Stop input, so neither drops `background_tasks`: one test holds each (`tests/test_helper_running.py`, `desktop/plugin/claude-code/tests/cockpit.test.ts`). Evidence for the boxes: that Python file, `desktop/tests/helper-running.test.mjs` and `desktop/tests/return-estimate.test.mjs`. Nothing was looked at in the running app.

A helper can die without waking main. After 10 minutes with no event from it the project turns amber, is listed as waiting and you get the notification (`COCKPIT_AGENT_STATE_DECAY_SECONDS` changes the time). A helper that is silent for that long and still alive calls you too early in the same way.

The installed hook's own fallback file, written when no sidecar runs, has no `helper_running`, so there a turn that ends still calls you.

Found while checking the work on 2026-12-29 and fixed: a stop hook can send a turn on to a second stop, and that stop forgot a question asked, or a card filed, before the first one. The cockpit would then have stayed quiet. The second stop now keeps what the first one found (`stop_needs_you` in `agent_hooks.py`), with two tests.

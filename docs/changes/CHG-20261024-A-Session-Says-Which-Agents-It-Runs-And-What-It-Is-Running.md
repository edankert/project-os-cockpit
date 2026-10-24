---
type: "[[change]]"
id: CHG-20261024-A-Session-Says-Which-Agents-It-Runs-And-What-It-Is-Running
title: "A Claude session says which agents it runs and what it is running now, in the session list and in the strip above the terminal"
status: merged
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[TASK-0689-A-Session-Says-Which-Agents-It-Has-Running-And-What-It-Is-Running]]", "[[ISS-0327-The-Session-List-Does-Not-Say-Which-Agents-A-Session-Has-Running-Or-What-Command-It-Is-Running]]"]
commit: "327fbe1"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py", "desktop/plugin/claude-code/hooks/register.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: ["[[ISS-0327-The-Session-List-Does-Not-Say-Which-Agents-A-Session-Has-Running-Or-What-Command-It-Is-Running]]"]
features: []
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]", "[[project-os-deck#DES-0007]]"]
---

# A session says which agents it runs and what it is running

## Summary

While two review agents run and the main loop runs a test suite, the strip above the cockpit's terminal now reads `working — Bash: python3 tools/scripts/run-tests.py … · 2 independent-reviewer`. Before, it said `working — Bash`, and nothing said agents were running. The session list serves the same facts, so Deck can adopt them. Edwin asked for this on 2026-10-24 ("we need to show when a review agent is running"), and chose to build it in the cockpit first.

## What changed

- **The session list.** Each entry in `/api/cockpit/sessions`, and the session blocks of `/api/cockpit/state`, carry two new fields:
  - `agents`: the agents the session runs, each with its id, its kind (`independent-reviewer`), the description it was started with, when it started, and the call it runs now.
  - `running`: the call the main loop runs now, as its tool, its first words (the start of a `Bash` command) and when it started, or `null`.
  - Both are empty and `null` once the session is not live.
- **When an agent leaves the list.** At its `SubagentStop`, or when the session ends or starts again. A turn ending does not remove it, because an agent started in the background outlives the turn.
- **When a call stops being "running".** At its `PostToolUse` or `PostToolUseFailure`. The main loop's calls also close at `Stop`, at an Esc interrupt and at the next prompt. An agent's calls close when the agent stops.
- **The strip.** The row's text names the main loop's running call in its own words. A chip counts the agents by kind; its tooltip gives each agent's description and current call.
- **The cockpit plugin.** It now posts PreToolUse from the `tool.call` hook instead of `classic.PreToolUse`. Only `tool.call` says which agent a call runs in. It also fires only for a call that actually runs, so a call refused at the permission prompt never shows as running, and an edit that was refused is no longer counted as a touched file. The plugin also forwards `PostToolUseFailure`.

## What a person notices

- Start two reviewers in the background and run the tests: the strip shows the test command and `2 independent-reviewer`. Hovering the chip shows what each reviewer was asked and what it runs.
- When the reviewers finish, the chip goes. When the command finishes or fails, the text falls back to the last tool, as before.
- A test run started in the background, or inside `git push`, is not a "running" call here: its call returns at once. The project row above shows that run, from the test-run file (FEAT-0162).

## Limits

- Two agents of one kind started together may swap descriptions. The description comes from the oldest waiting `Agent` call of that kind; both agents are still listed.
- A Claude session reporting through the old settings hooks (no cockpit plugin) sends no `agent_id` with PreToolUse. An agent's calls then show as the session's own.

## Verification

- `tests/test_session_work.py`, 11 tests. 249 passed across every pytest file that reads the session tracker.
- `claude plugin test .`: 52 pass, one new test and a new case in the lifecycle test.
- `node --test tests/*.test.mjs` after `npm run build`: 240 pass. New: `session-agents.test.mjs`.
- Each guard was undone once and a test failed: the `agent_id` the plugin sends, the failure it forwards, and in the sidecar the closing of calls at Interrupt, at a failure and when an agent stops, keeping an agent's calls open when the turn ends, removing a stopped agent, clearing on SessionStart, the live check, and matching descriptions by kind.
- Seen in a hidden Electron window against a scratch sidecar, light and dark, with a scripted session posted to `/api/agent-hook`. After the scripted session ended its calls and agents, the list served `agents: []` and `running: null`.

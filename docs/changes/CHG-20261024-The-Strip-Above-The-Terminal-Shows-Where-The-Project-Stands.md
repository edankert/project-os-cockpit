---
type: "[[change]]"
id: CHG-20261024-The-Strip-Above-The-Terminal-Shows-Where-The-Project-Stands
title: "The strip above the cockpit's terminal shows where the project stands, a test run as it runs and CI while it runs, and cockpit terminals no longer show the line above the Claude prompt"
status: merged
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[TASK-0682-The-Sidecar-Answers-What-The-Strips-Project-Row-Needs-In-One-Request]]", "[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]", "[[TASK-0684-The-Cockpits-Segment-Leaves-The-Line-Above-The-Claude-Prompt]]", "[[TASK-0685-Cockpit-Terminals-Turn-Off-Project-Os-Line-Above-The-Prompt]]", "[[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model]]", "[[TASK-0686-The-Project-Rows-Promises-Are-Proved-And-The-Register-Updated]]"]
commit: "f816f7f, d1922fd, 1b5a720, 2f0e161"
pr: ""
impacts: ["src/project_os_cockpit/project_row.py", "src/project_os_cockpit/model_pin.py", "src/project_os_cockpit/agent_hooks.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/project-row.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html", "desktop/src/ipc/needs-others.ts", "desktop/src/ipc/needs-elsewhere.ts", "desktop/src/ipc/terminal.ts", "desktop/src/main.ts", "desktop/src/preload.ts", "desktop/plugin/claude-code/hooks/register.ts", "tools/scripts/ci-status.py", "tools/adapters/claude-code/plugin/hooks/register.ts"]
platforms: []
issues: []
features: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]", "[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[project-os-dev#TASK-0220-A-Terminal-Can-Turn-Off-The-Project-Line]]", "[[project-os-dev#TASK-0221-Ci-Status-Wait-Saves-The-CI-File-While-Runs-Are-In-Progress]]"]
---

# The strip above the terminal shows where the project stands

## Summary

The facts that sat on the line above the Claude prompt now sit in the strip above the cockpit's terminal, and cockpit terminals no longer show that line. Edwin asked for this on 2026-10-24: he did not like the line above the prompt, wanted the information "in the strip above the console", and especially wanted to see "the ongoing testing and waiting for CI/CD". The strip grows a second row, the project row, shown whenever a workspace is open, with or without an agent session.

## What changed

- **The project row.** Left to right: the focus item with its status and phase, the validator's error and review-stale counts, `N need you` here and `M in other projects`, the latest test run, CI, and the routing hint, dimmed. A fact that cannot be read is left out, never shown as 0. It sits above the session row, which is unchanged.
- **A test run as it runs.** While `run-tests.py` runs, the row reads like `tests 3/5 ✗1 ⏱1 ▶ TST-0004 12/60 8m` and is read again every 5 seconds. A run whose process has gone reads as stopped. A finished run stays for 10 minutes: `tests passed 5/5`, or the failures in red.
- **CI while it runs.** A running workflow reads like `CI ▶ validate-docs aaaa111 3m`; a failed one reads like `CI ✗ link-check 65c6de9` in red until a newer run passes. Green or unknown CI shows nothing. `ci-status.py --wait` now saves CI's state each time a run changes state, so the row shows CI running during the wait (project-os `411768c`).
- **Clicks.** The focus item opens its note; the test and CI facts open the Tests page; the needs-you counts switch the navigator to Overview.
- **A narrow window.** The row leaves out the routing hint first, then the validator counts, then the needs-you counts, then the focus item. The test run and CI are never left out.
- **No line above the Claude prompt in a cockpit terminal.** Every terminal the cockpit starts sets `PROJECT_OS_NO_LINE=1`, a switch project-os added for this (project-os `3e12a76`). project-os's wrong-model warning row still appears there. A plain terminal outside the cockpit shows project-os's line as before.
- **The cockpit plugin draws nothing on the line.** Its counts and the Open in cockpit button are gone. `/cockpit-needs` and `/cockpit-release` stay.
- **A session on the wrong model.** While a live Claude session runs a model `.claude/settings.json` does not pin, the session row says `runs <model>; this repo pins <pin>` in the warning colour.
- **Routes and channels.** `GET /api/cockpit/project-row` answers every fact, worded, loopback-only, and a 500 on failure. `/api/cockpit/state`'s session carries `model` and `model_warning`. The renderer asks the shell for the other projects' count over a new IPC channel, `needs:others`.

## What a person notices

- With nothing running, the strip above the terminal reads like `TASK-0683 doing · PHASE-046 · 11 review-stale · 11 need you · CI ✗ link-check 65c6de9 · route: implement here`.
- During a push, the same row fills with the test run, then shows CI running while `ci-status.py --wait` waits.
- Starting `claude` in a new cockpit terminal shows no line above the prompt. A cockpit terminal opened before the app was restarted keeps the line until it is closed, because a tmux session keeps the environment it started with.

## Verification

- `pytest`, 2026-10-24: 2306 passed, 12 skipped. New: `tests/test_project_row.py` (17) and `tests/test_model_pin.py` (7), which runs project-os's own model comparison cases.
- `node --test tests/*.test.mjs` in `desktop/` after `npm run build`: 237 pass. New: `project-row.test.mjs`, `model-warning.test.mjs`, and a case in `terminal-inherited-env.test.mjs`.
- `claude plugin test .`: 51 pass in the cockpit plugin, 33 in project-os's.
- Each guard was undone once and a test failed: the loopback check on the route, the line route no longer being read, the variable in a terminal's environment, the switch itself, the CI fetch with the line off, the agent check on the warning, the live check in the strip, and the save during `--wait`.
- Seen live: the strip in a hidden Electron window against a sidecar on this repo, light and dark, wide and narrow. No line above the prompt with the variable set, and the wrong-model warning alone, in Claude Code 2.1.310 sessions started in a private tmux server.
- Not yet seen in the app itself, which needs a restart. That walk is TST-0098.

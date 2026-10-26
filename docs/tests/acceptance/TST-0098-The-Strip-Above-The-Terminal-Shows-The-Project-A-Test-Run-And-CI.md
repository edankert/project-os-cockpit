---
type: "[[test]]"
id: TST-0098
aliases: ["TST-0098"]
title: "The strip above the cockpit's terminal shows where the project stands, a test run as it runs and CI while it runs, and the line above the Claude prompt no longer carries the cockpit's facts"
status: retired
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-26
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
scope: feature
level: acceptance
entrypoint: "The agent strip above the embedded terminal, in the cockpit window"
command: ""
last_verified: ""
covers: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
issues: []
tasks: ["[[TASK-0682-The-Sidecar-Answers-What-The-Strips-Project-Row-Needs-In-One-Request]]", "[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]", "[[TASK-0684-The-Cockpits-Segment-Leaves-The-Line-Above-The-Claude-Prompt]]", "[[TASK-0685-Cockpit-Terminals-Turn-Off-Project-Os-Line-Above-The-Prompt]]", "[[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0097-The-Cockpits-Counts-And-Open-Button-Sit-On-The-Project-Line]]", "[[TST-0064-Session-Visible-While-Runs]]"]
area: ""
after: []
tags: [test, acceptance, agent-strip, test-runs, ci]
---

# The strip above the terminal shows the project, a test run and CI

> [!warning] Retired 2026-10-26, never run
> Edwin: "amend ADR-0044, retire the band tests, and start TASK-0702". This check tests the band above the terminal and the top bar's test run and CI, which DES-0017 moves to the project cards; TASK-0703 removes it. FEAT-0162 closes on its automated tests and an independent review. The surfaces that replace the band are checked by [[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane|TST-0103]] and [[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers|TST-0105]].

## Purpose

Confirms what FEAT-0162 promises: the facts that used to sit on the line above the Claude prompt are in the agent strip above the cockpit's terminal, the strip shows a test run while it runs and CI while it runs, and a cockpit terminal no longer shows the project line. Edwin answered FEAT-0162's questions as recommended: the Open in cockpit button is gone and the two commands stay (step 8).

**Narrowed on 2026-10-25 by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]].** The project row became line 1 of the Now band, and FEAT-0162 criteria 1, 2, 10 and 11 are retired. Their parts below are marked **do not walk**; [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]] checks what replaced them. Still walk the test run, CI, the missing project line, the two commands, the terminal's own warning row, the plain terminal, and the narrow window for the test run and CI.

**Moved on 2026-10-26 by [[TASK-0700-Each-Worker-Row-Shows-Its-Context-Cache-And-Cost-And-CI-Moves-To-The-Top-Bar|TASK-0700]].** At Edwin's request the test run and CI left the band for the right-hand end of the top bar, just left of the right pane's toggle. Read "the row" in steps 2 to 5, 6 and 11 as that place. What they show and when has not changed.

## Setup

- The desktop app rebuilt and restarted after FEAT-0162's last task. Then close each cockpit terminal and open a new one: a tmux session keeps the environment it started with, so a terminal from before the restart still shows the line.
- project-os-cockpit synced to project-os `411768c` or later: `3e12a76` carries the line switch (TASK-0685) and `411768c` makes `ci-status.py --wait` save CI's state while it waits (step 4).
- A focus item set in this repo's `SNAPSHOT.yaml`, and at least one other project open in the cockpit with something owed.
- For step 4, a commit pushed to a branch whose CI takes a few minutes; for step 5, a branch whose CI fails (a deliberately failing test on a scratch branch is the cheapest way).

## Steps

1. Open project-os-cockpit in the cockpit with no agent session running.
2. Start a test run in the embedded terminal: `python3 tools/scripts/run-tests.py`.
3. While it runs, stop it with Ctrl+C, then start it again and let it finish.
4. Push the commit and run `python3 tools/scripts/ci-status.py --wait`.
5. Switch to the branch whose CI fails and run `python3 tools/scripts/ci-status.py`.
6. Click the focus item in the strip, then the test fact, then the needs-you count.
7. Start `claude` in the cockpit terminal.
8. Type `/cockpit-needs`, then Esc; type `/cockpit-release`, then Esc.
9. Run `/model` and switch to a model other than the one `.claude/settings.json` pins.
10. Open a plain macOS Terminal in the same repo and start `claude`.
11. Narrow the cockpit window to its smallest width.

## Expect

- Step 1: **do not walk** (retired by FEAT-0163; the trail replaces the focus item, TST-0099 step 1). Was: the strip shows one row, the project row: the focus item's ID, status and phase; the validator's error and review-stale counts if above zero; `N need you` matching the Needs you badge; `M in other projects` if above zero. No session row.
- Step 2: within a few seconds the project row shows how many commands have finished out of how many, how many failed or timed out, the command running now and the elapsed time, and these move as the run goes.
- Step 3: after Ctrl+C the run reads as stopped or interrupted, not running. After the second run ends, the row says it passed or how many failed, and that fades after about 10 minutes.
- Step 4: within a few seconds of the first poll, the row names the running workflow, the commit and how long it has run, while `--wait` is still waiting. When it finishes green, the CI fact goes.
- Step 5: the row names the failed workflow and its commit in the error colour.
- Step 6: the Tests page opens. **Do not walk** the focus item and the needs-you count: the focus item is now the trail (TST-0099 step 7), and the needs-you count left the strip.
- Step 7: there is no line above the Claude prompt: no focus item, no counts, no tests or CI, no `need you`, no Open in cockpit button. The band now shows the main session's row under line 1.
- Step 8: each command opens a pane with its answer, and no Claude turn starts.
- Step 9: the warning row appears above the Claude prompt. **Do not walk** the strip's `runs <model>; this repo pins <pin>`: FEAT-0163 removed it from the strip, because the terminal's row already says it.
- Step 10: the plain terminal shows project-os's line as before, with the focus item, counts and route, and no cockpit segment.
- Step 11: a test run and CI are not left out while the top bar has room for its own controls, and no fact is shown as 0. In a centre pane narrower than about 300 px (a 760 px window with both side panes open), they are cut from their end and then hidden, never drawn over the right pane's toggle. **Do not walk** the old drop order (routing hint, validator counts, needs-you counts, focus item): none of those is on the band now, and TST-0099 step 8 checks what line 1 leaves out first.

## Not this check

- The Tests page's own drawing of the run and CI: FEAT-0161.
- The other projects' count matching the draft home window in detail: TST-0097 step 2 checked that rule, and the same function now feeds the strip.
- Codex: the project row is the same whichever agent runs; Codex's session row is TST-0011.

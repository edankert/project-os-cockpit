---
type: "[[feature]]"
id: FEAT-0162
aliases: ["FEAT-0162"]
title: "The strip above the cockpit's terminal says where the project stands, how far a test run has got and whether CI is still running, instead of the line above the Claude prompt"
status: doing
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-25
source:
  - "Edwin 2026-10-24, answering open question 1: 'hide the whole line in cockpit terminals'"
  - "Edwin 2026-10-24: 'Let's keep developing this first. We now have this strip above the prompt in claude and I don't like it I very much prefer to have this data in the strip above the console, this is where we normally keep this information, I would be happy to make this strip a little bigger to more clearly identify what is going on, like the ongoing testing and waiting for CI/CD to return etc ...'"
goal: "A person working in the cockpit sees where the project stands in the agent strip above the embedded terminal, not on a line inside Claude Code's prompt area. The strip grows a second row that shows the focus item, what needs the person, how far a test run has got while it runs, and whether CI is still running or has failed."
requirements: []
tasks:
  - "[[TASK-0682-The-Sidecar-Answers-What-The-Strips-Project-Row-Needs-In-One-Request]]"
  - "[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]"
  - "[[TASK-0684-The-Cockpits-Segment-Leaves-The-Line-Above-The-Claude-Prompt]]"
  - "[[TASK-0685-Cockpit-Terminals-Turn-Off-Project-Os-Line-Above-The-Prompt]]"
  - "[[TASK-0686-The-Project-Rows-Promises-Are-Proved-And-The-Register-Updated]]"
  - "[[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]"
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run]]"
  - "[[FEAT-0020-Agent-Activity-Surfaces]]"
  - "[[FEAT-0031-Ambient-Status-Consolidation]]"
  - "[[FEAT-0051-Validator-Errors-As-Session-Work]]"
  - "[[FEAT-0160-A-Draft-Window-Shows-What-Needs-You]]"
  - "[[DES-0015-The-Cockpit-In-Layers]]"
  - "[[REQ-0019-Agent-Fleet-Visibility]]"
  - "[[project-os-dev#FEAT-0041-Project-Os-Mod]]"
  - "[[project-os-dev#REFERENCE-PROJECT-LINE-CONTRACT]]"
  - "[[RISK-0004-Hook-Injection-Surface]]"
---

# The strip above the terminal says where the project stands

**Acceptance check retired (2026-10-26).** Edwin: *"amend ADR-0044, retire the band tests, and start TASK-0702"*. [[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI|TST-0098]] is retired without being run. [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]] removes the band, and it moves the test run and CI from the top bar onto the project cards ([[TASK-0703]], [[TASK-0716]]). This feature closes on its automated tests and an independent review.

**Narrowed by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]] (2026-10-25).** Edwin chose to redraw the strip as a Now trail with one row per worker, and to drop from it what the window already shows. Criteria 1, 2, 10 and 11 below (the focus item with phase, the needs-you counts, the wrong-model warning in the strip, the routing hint) retire when FEAT-0163's TASK-0692 lands; walk only TST-0098's steps for the other criteria. Decision 1's "repeated in the strip" is reversed by FEAT-0163 decision 3; project-os's warning row in the terminal stays.

**Planned 2026-10-24.** Edwin answered question 1 the same day: the whole line goes in cockpit terminals (Decisions, below). The tasks wait at `backlog` for his answers to questions 2 and 3; each task says which answer it needs. The delivery plan is `plan/PLAN.md`; the acceptance check is [[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI|TST-0098]].

## Goal

Edwin does not want the project's facts on the line above the Claude Code prompt. He wants them in the agent strip above the cockpit's embedded terminal, which is where the cockpit already shows the live session. The strip may grow to make room. It should make plain what is going on right now, for example a test run in progress or a push waiting for CI.

## As reported

> "Let's keep developing this first. We now have this strip above the prompt in claude and I don't like it I very much prefer to have this data in the strip above the console, this is where we normally keep this information, I would be happy to make this strip a little bigger to more clearly identify what is going on, like the ongoing testing and waiting for CI/CD to return etc ..."
>
> Edwin, 2026-10-24, in project-os-cockpit.

Terms, as this note reads them:

- **"the strip above the prompt in claude"** is the project line: one row that Claude Code draws above its prompt. Its first part comes from project-os's plugin ([[project-os-dev#FEAT-0041-Project-Os-Mod]]): the focus item, its status and phase, the validator's counts, the routing hint, and the tests and CI segment ([[project-os-dev#FEAT-0042-Test-Runs-And-CI-Results-Can-Be-Seen]]). Its last part is the cockpit's segment from [[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt|FEAT-0157]]: the needs-you counts and the Open in cockpit button.
- **"the strip above the console"** is the agent strip (FEAT-0020, TASK-0118): `#agent-strip` in `desktop/src/renderer/index.html`, drawn by `renderer.ts`. Today it shows only while an agent session is live, and it holds one row: the session's state dot, agent name, last prompt, touched notes, context, weight, cache, cost, queue and an expand caret.
- **"ongoing testing"** is the run that `run-tests.py` writes to `.project-os/runs/latest.json` as it goes. **"waiting for CI/CD to return"** is a workflow whose latest run in `.project-os/ci/latest.json` is still running. Both files are defined upstream in `tools/instructions/TEST-RUNS.md`, and the sidecar already reads them for the Tests page (`src/project_os_cockpit/test_runs.py`, FEAT-0161).

Note that the tests and CI facts Edwin names are drawn by **project-os's** half of the line, not the cockpit's. That is why open question 1 matters.

## Scope

**Settled by the request, and planned:**

- The agent strip gains a second row, the **project row**, that says where this workspace's project stands. The project row comes from one sidecar request and redraws when that answer changes ([[TASK-0682-The-Sidecar-Answers-What-The-Strips-Project-Row-Needs-In-One-Request|TASK-0682]], [[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row|TASK-0683]]).
- The project row shows a test run while it runs and CI while it runs or after it fails, in more words than the line had room for.
- The cockpit's segment leaves the line above the Claude prompt ([[TASK-0684-The-Cockpits-Segment-Leaves-The-Line-Above-The-Claude-Prompt|TASK-0684]]). Its facts move to the project row.

- **The whole line goes in cockpit terminals**, project-os's half as well as the cockpit's (decision 1). The facts project-os's half showed move to the project row: the focus item with its status and phase, the validator's error and review-stale counts, the routing hint, and the tests and CI segment ([[TASK-0685-Cockpit-Terminals-Turn-Off-Project-Os-Line-Above-The-Prompt|TASK-0685]], and an upstream task in project-os-dev).
- **A session on the wrong model is named in the strip** ([[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model|TASK-0687]]). project-os's warning row in the terminal stays as well (see decision 1).

**Waiting for Edwin (open questions below):**

- Whether `/cockpit-needs`, `/cockpit-release` and the Open in cockpit button stay (TASK-0684's second half).
- What exactly the project row shows (TASK-0683's list).

**Not in this feature:**

- The line outside the cockpit. A Claude session in a plain terminal keeps project-os's line unchanged; it never had the cockpit's segment.
- Removing project-os's wrong-model warning row from the terminal. It is a separate row above the line, not part of it, and it warns at the place the person types. The strip shows the same warning in addition (TASK-0687).
- Codex sessions. The project row is about the project, not the agent, so it appears the same whichever agent runs; nothing in Codex's path changes.
- DES-0015's layers. That design is still proposed ([[DES-0015-The-Cockpit-In-Layers]]); this feature uses today's counts.
- Starting `ci-status.py` from the sidecar. Who refreshes the CI file is a finding for TASK-0682, not a new background job here.

## Open questions for Edwin

Each question names the work that waits for it and a recommended default. Everything that does not depend on the answers is written already.

1. **Answered 2026-10-24: hide the whole line in cockpit terminals.** See decision 1. Recorded here so the numbering of questions 2 and 3 stays stable.
2. **Answered 2026-10-24 as recommended** (decision 3). **Do `/cockpit-needs`, `/cockpit-release` and the Open in cockpit button stay?**
   - **Recommended:** remove the button and keep the two commands. The button only brings the cockpit forward, and a person reading the strip is already in the cockpit; the focus item in the project row opens the note instead. The commands draw nothing until typed, cost no tokens, and answer questions the `cockpit` CLI cannot.
   - With that answer, FEAT-0157 keeps the commands, the shell's other-projects file and the line route, and TST-0097 keeps steps 6 to 9. If the commands go too, FEAT-0157 is superseded by this feature and TST-0097 is retired.
3. **Answered 2026-10-24 as recommended** (decision 4). **What exactly does the taller strip show?**
   - **Recommended:** the session row stays as it is and still shows only while a session is live. A second row, the project row, shows whenever a workspace is open, with or without a session. From left to right:
     - the focus item's ID, status and phase, which opens its note when clicked;
     - the validator's error count and the review-stale count, each left out at zero;
     - `N need you` here and `M in other projects`, with FEAT-0157's rules: above zero only, never 0, `M+` when a project could not be read;
     - while a test run is going: how many commands of how many have finished, how many failed or timed out, the command running now, and the elapsed time, worded like `test-status.py --segment` so the strip and a terminal read alike; for 10 minutes after it ends, whether it passed or how many failed; clicking it opens the Tests page;
     - while a CI workflow is running: its name, the commit, and how long it has run, so "waiting for CI" is visible; after it fails, its name and the commit in red until a newer run passes; nothing when CI is green or unknown;
     - the routing hint, at the end and dimmed.
   - Each fact that cannot be read is left out, never shown as 0, as on the line.
   - The strip grows by one row, about 22 pixels. Its expanded detail panel is unchanged.

## Decisions

1. **The whole project line is hidden in cockpit terminals** (Edwin, 2026-10-24: "hide the whole line in cockpit terminals"). In a terminal the cockpit starts, neither project-os's half nor the cockpit's half of the line appears. Outside the cockpit, project-os's line is unchanged. The facts project-os's half showed get a home in the project row. *Assumption, open to dispute:* "the whole line" means the line, not project-os's wrong-model warning row above it. The warning row stays in the terminal and is repeated in the strip, because it warns at the place the person types and because the same plugin also puts the warning into the model's context.
2. **How the line is hidden: project-os gains a neutral switch, and the cockpit's shell sets it** (planner, 2026-10-24, on what was checked; Edwin may overrule). Two ways were checked against the project line contract:
   - **A neutral switch in project-os (chosen).** project-os's plugin reads an environment variable that project-os names and documents, for example "do not draw the project line". When the variable is set, the plugin draws no line but still draws the warning row, still leaves the close-out marker, and still refreshes CI in the background. The cockpit's shell sets the variable in the terminals it starts. project-os never names the cockpit, so the contract's rule holds. It works whichever plugin is the outer drawing hook. **It does not exist today:** `tools/adapters/claude-code/plugin/hooks/register.ts` reads no environment variable, so this needs an upstream change in project-os-dev and a template sync.
   - **The cockpit's outer hook drops the line (not chosen).** It is possible: a hook may rewrite the tree `next(e)` returns (contract, "What the declarations say", 1), and the line is a Box keyed `project-os:line` that can be left out of a rebuilt tree while the unkeyed warning Text is kept. But it works only while the cockpit plugin is the outer hook. That order was seen once, on 2026-10-14 in Claude Code 2.1.300, with a restart and never with a plugin refresh. Claude Code's declarations leave the order of two `user` plugins open (contract, "What the declarations say", 4). If the order flips, project-os draws its line after the cockpit's hook and the line comes back with nothing failing. It would also change the contract's rules, which today only add to the drawing. It needs no upstream work. That makes it a possible stopgap if the upstream change is slow, and Edwin's call.

3. **The Open in cockpit button goes; `/cockpit-needs` and `/cockpit-release` stay** (Edwin, 2026-10-24: "go with your suggestions for all", answering question 2 as recommended). FEAT-0157 keeps the commands, the shell's other-projects file and the line route; TST-0097 keeps steps 6 to 9.
4. **The strip shows question 3's recommended contents** (Edwin, 2026-10-24, the same answer). The session row is unchanged; the project row shows whenever a workspace is open, left to right: focus item, validator counts, needs-you counts, test run, CI, routing hint. Criterion 9 below stands as written.

## Acceptance Criteria

Written now so they can be checked; criterion 6 follows decision 1, and criterion 9 depends on question 2 and uses the recommended answer. They are rewritten if Edwin answers otherwise.

1. With a workspace open and no agent session, the strip shows the project row: the focus item with its status and phase, and the other facts in criterion 2 that can be read. **Retired 2026-10-25 by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]]**: line 1 of the Now band shows the trail of the item the session works on instead (FEAT-0163 criteria 1 and 4).
2. The project row's needs-you counts follow FEAT-0157's rules: `N needs you` (one) or `N need you` (more) only above zero, equal to the cockpit's Needs you badge; `M in other projects` only above zero, `M+` when a project's count is missing or older than a day; neither is ever shown as 0. **Retired 2026-10-25 by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]]**: the needs-you counts left the strip, because the top bar's badges and the left pane already show them (FEAT-0163 decision 3).
3. While `run-tests.py` is running, the project row shows how many commands have finished out of how many, the failed and timed-out counts, the command running now and the elapsed time, and it updates within a few seconds of each command finishing. A run whose process has gone reads as stopped, as on the Tests page.
4. While the latest run of a CI workflow on the branch is running, the project row names it, its commit and how long it has run. When it fails, the row names it in red until a newer run passes. When CI is green or unknown, the row shows nothing about CI.
5. Clicking the focus item opens its note; clicking the test or CI fact opens the Tests page. **Half retired 2026-10-25 by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]]:** the focus item is now the trail, whose clicks FEAT-0163 criterion 1 promises. The test and CI clicks still hold.
6. In a cockpit terminal running Claude, there is no project line above the prompt: neither project-os's facts nor the cockpit's segment. The wrong-model warning row still appears there when the model is wrong.
7. In a plain terminal outside the cockpit, project-os's line is unchanged.
8. The project row's sidecar route refuses a request from another machine, and answers 500, never zeros, when it cannot read.
9. With question 2 answered as recommended, there is no Open in cockpit button anywhere in Claude Code, and `/cockpit-needs` and `/cockpit-release` still answer in a pane without a Claude turn.
10. When a live Claude session in this workspace runs a model other than the one `.claude/settings.json` pins, the strip says so in the theme's warning colour, naming both models; the warning goes when the session ends or switches to the pinned model. **Retired 2026-10-25 by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]]**: the warning left the strip, because project-os's warning row in the terminal still shows it (criterion 6). The sidecar still serves `model_warning`.
11. The project row's routing hint matches what project-os's line would have shown for the same focus item. **Retired 2026-10-25 by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]]**: the routing hint left the strip, because it is meant for the model (FEAT-0163 decision 3).

## Findings

- **The data is already in the sidecar, apart from the other projects' counts.** `obligations.badges_payload` gives this project's needs-you total (the line route, `GET /api/cockpit/line`, already returns it). `test_runs.run_payload` and `ci_payload` read the two run files and decide their wording for the Tests page. The validator's counts are what the strip's detail panel already shows (`currentValidationErrors`). The focus item comes from the snapshot.
- **The other projects' counts come from the shell, not a file.** FEAT-0157 had the shell write `needs-elsewhere.json` because the plugin runs inside Claude Code and cannot reach the shell. The strip is in the shell's own window, so the renderer can ask the main process for the same numbers over IPC, from the same function the draft home window uses (`home-window.ts`, `buildProject`). The file stays only while `/cockpit-needs` needs it.
- **The sidecar does not know a session's model.** The cockpit plugin posts lifecycle events and cost and context to `/api/agent-hook`, but no model name (checked in `agent_hooks.py` and the plugin's `register.ts`). TASK-0687 adds it. The pin is in `.claude/settings.json`, which project-os's plugin already reads for its warning.
- **The routing hint is computed by a project-os hook script**, `model-routing-hint.sh`, from the focus item's status. The sidecar does not compute it today; TASK-0682 decides whether to run that script on snapshot change or leave the hint out.
- **Who refreshes the CI file.** `.project-os/ci/latest.json` changes only when `ci-status.py` runs: at session start, after a push with `--wait`, and between turns from project-os's plugin (`--max-age 300`). With the line off (decision 1), the plugin's background CI refresh must keep running, or the strip shows CI's state only as fresh as the last push. TASK-0682 checks whether `ci-status.py --wait` rewrites the file while it waits; if it does not, "waiting for CI" is visible only through the plugin's refresh.
- **`ci-status.py --wait` does not rewrite the CI file while it waits** (checked 2026-10-24, TASK-0682). It polls `gh` and saves `.project-os/ci/latest.json` only after every run has finished. So the strip shows CI as running only when something else refreshed the file during the run: project-os's plugin, between turns, at most every five minutes. Saving on each poll would be a small upstream change to `ci-status.py`.
- **The strip hides itself with no live session today** (`renderer.ts`, around line 15821: `agentStrip.hidden = activeQueueItems.length === 0`). The project row needs the strip visible whenever a workspace is open, with only the session row hidden. This changes FEAT-0020's behaviour; TST-0064 ("session visible while it runs") is the check to re-read.
- **Space.** The strip is a single row between the document stage and the terminal. One more row takes about 22 pixels from the terminal or the document.

## Impact analysis (2026-10-24)

Checked: [[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt|FEAT-0157]], [[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run|FEAT-0161]], [[FEAT-0020-Agent-Activity-Surfaces|FEAT-0020]], [[FEAT-0031-Ambient-Status-Consolidation|FEAT-0031]], [[FEAT-0051-Validator-Errors-As-Session-Work|FEAT-0051]], [[REQ-0019-Agent-Fleet-Visibility|REQ-0019]], [[DES-0015-The-Cockpit-In-Layers|DES-0015]], PHASE-046's exit criteria, and project-os-dev's project line contract and FEAT-0041.

1. **FEAT-0157, overlapping scope with different behaviour.** Its criteria 1 to 4 and 6 promise facts on the line; this feature takes them off it. Resolution: this feature narrows FEAT-0157. Those criteria are retired when TASK-0684 lands, and TST-0097's steps 1 to 5 and 10 with them. FEAT-0157's note says so. Not a decision for Edwin beyond question 2, because his request is the resolution.
2. **The project line contract, a cross-repository conflict.** project-os-dev's REFERENCE-PROJECT-LINE-CONTRACT and FEAT-0041 say project-os's line appears in every session, inside the cockpit or not. Hiding it in cockpit terminals contradicts that. **Edwin resolved it on 2026-10-24** (decision 1). The contract and `ADAPTER.md` change upstream with the switch (decision 2).
3. **PHASE-046's exit criterion about the line.** It promises the cockpit's facts at the end of the line. It is rewritten when this feature lands; the phase note marks it now.
4. **FEAT-0020, behaviour change.** The strip shows with no live session. No requirement forbids it; REQ-0019 says the agent strip "remains in chrome" as ambient status, which this keeps.
5. **FEAT-0031, one place per scope.** It says coarse agent state appears once per scope. The project row adds project state, not agent state, and the needs-you count also shows on the Needs you badges. Not a conflict, since the line already repeated the badge's number; noted so the duplication is deliberate.
6. **DES-0015, direction.** That proposed design moves cost, context and cache out of the strip into the record, while this feature adds to the strip. DES-0015 is not accepted, so there is no conflict today; if it is accepted, the project row is one of the things it would fold.

No requirement conflicts.

## Risk scan (2026-10-24)

- **A new environment variable** applies (decision 2): the shell sets project-os's line switch in its terminals. TASK-0685 adds it to [[RISK-0004-Hook-Injection-Surface|RISK-0004]], which already lists what the shell sets in a terminal's environment.
- **A new field in the hook payload**: the session's model name (TASK-0687). It is not a secret and stays on the loopback route, so no new risk.
- No new external dependency, no new long-running step, no path or layout change, and no new credential exposure. The project row reads files and routes the sidecar already reads; its route is loopback-only like the line route, because a test's last output line can carry a secret.

## Verification

Not started.

## Links

- Phase: [[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]
- Narrows: [[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]
- Reads what: [[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run]]
- Acceptance: [[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]
- Code: `desktop/src/renderer/index.html` (`#agent-strip`), `desktop/src/renderer/renderer.ts` (agent strip, around line 15713), `desktop/src/ipc/home-window.ts`, `desktop/plugin/claude-code/hooks/register.ts`, `src/project_os_cockpit/test_runs.py`, `src/project_os_cockpit/server.py`, `src/project_os_cockpit/obligations.py`

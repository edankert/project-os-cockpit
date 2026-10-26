---
type: "[[feature]]"
id: FEAT-0163
aliases: ["FEAT-0163"]
title: "The strip above the terminal shows what the session is working on as a phase, feature and task trail, and one row per worker naming the tickets it reads, writes and creates"
status: doing
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source:
  - "Edwin 2026-10-25, prompt 1: 'Don't really get enough info from the line above the terminal (also not all terminals seem to be fixed when I relaunch them they still have the actual line above the prompt instead?) can we fully redesign this and rework the two sections we now have above the terminal fully? Can you suggest options? Also I think we need to do some work about the overview page it is a little bit too much of a mess. Instead what do we need to show on the overview page: the current actual active phase and features/tasks/issues/requirements in the phase which we are working on or are going to work on. Then the other phases with active items (i.e. active phases) these need to be shown differently and then the planned but not active phases and then the hidden completed phases ... looking at the overview page at the top I see the Now section with the PHASE and the feature which is great (I would like to see exactly this above the actual terminal so I can see this on all pages) but this needs to change to something else if we are doing something else ... review and suggest approach.'"
  - "Edwin 2026-10-25, prompt 2: '1. yes, 2. A but I would like to discuss the actual content before it gets implemented and do not want to duplicate the content already on the screen. 3. no they should not drop to one line links and definitely not at the bottom, where we won't see them ... On the now section can we mark the needs you items for each phase, so we can hide away needs you items (decisions) which are not required for the actual current active phase? (review and suggest)'"
  - "Edwin 2026-10-25, prompt 3: 'I am wondering ... the goal was to show the underlying agents and what they were doing as well and this doesn't feel like it does. Although this depends, does or could a sub-agent work on other sub-tickets? In which case I would like to see exactly what the agent is actually working on.'"
  - "Edwin 2026-10-25, prompt 4: '1. yes (let's start with 4 for now) 2. the row needs to show the tickets it reads, writes and creates (as it happens) 3. not sure what this means, if this means that we duplicate information then no.'"
  - "Edwin 2026-10-25, prompt 5: '1. agree, meters in the panel 2. yes 3. your suggestion'"
  - "Edwin 2026-10-26, after the restart: 'This is not working for me, I expected a row per agent where each agent shows the tickets they are working on. Also, each agent should keep track of the context size, cold/warm and the $value like previously. The CI/CD links can maybe be shown somewhere else ???'"
goal: "A person working in the cockpit sees, above the embedded terminal on every page, which item the session is working on as a phase, feature and task trail, and one row for the main session and for each running agent naming the tickets that worker reads, writes and creates as it happens. Anything the window already shows elsewhere leaves the strip."
requirements: []
tasks:
  - "[[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]]"
  - "[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]"
  - "[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]"
  - "[[TASK-0693-The-Now-Bands-Promises-Are-Proved-And-The-Register-Updated]]"
  - "[[TASK-0700-Each-Worker-Row-Shows-Its-Context-Cache-And-Cost-And-CI-Moves-To-The-Top-Bar]]"
  - "[[TASK-0701-A-Note-Read-Or-Written-Through-A-Shell-Command-Counts-As-A-Ticket]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
  - "[[FEAT-0020-Agent-Activity-Surfaces]]"
  - "[[FEAT-0038-Console-Progress-Rail]]"
  - "[[FEAT-0031-Ambient-Status-Consolidation]]"
  - "[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"
  - "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
  - "[[ISS-0327-The-Session-List-Does-Not-Say-Which-Agents-A-Session-Has-Running-Or-What-Command-It-Is-Running]]"
  - "[[REQ-0019-Agent-Fleet-Visibility]]"
  - "[[DES-0015-The-Cockpit-In-Layers]]"
  - "[[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model]]"
---

# The strip shows what the session and each agent is working on

**Acceptance check retired (2026-10-26).** Edwin: *"amend ADR-0044, retire the band tests, and start TASK-0702"*. [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]] is retired without being run, because [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]] replaces the band with worker cards ([[TASK-0703]]). This feature closes on its automated tests, listed under Verification, and an independent review. What it built in the sidecar stays: the per-worker tickets, shell reads and meters feed the worker cards.

The strip above the cockpit's terminal is redrawn as a "Now" band: one line saying which item the session works on, and one row per worker saying which tickets that worker reads, writes and creates. Edwin chose this layout (option A) and answered every question about it on 2026-10-25, so nothing waits on him. The delivery plan is `plan/PLAN.md`; the acceptance check is [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]].

Terms used in this note:

- **Worker**: the main session, or one agent it started.
- **Ticket**: a project-os note with an ID in its file name, such as `TASK-0683-….md`.
- **Now item**: the ticket the main session is working on (decision 2).
- **Trail**: the Now item with its phase and parent, as `phase ▸ feature ▸ task`.

## Goal

Edwin does not get enough from the two rows above the terminal today: FEAT-0162's project row (`#project-row`) and FEAT-0020's session row (`#agent-strip`). He wants the trail the overview's Now band shows, above the terminal so it is visible on every page, and he wants to see what each agent is actually working on. The strip should not repeat what the window already shows elsewhere.

## As reported

> "Don't really get enough info from the line above the terminal (…) can we fully redesign this and rework the two sections we now have above the terminal fully? (…) looking at the overview page at the top I see the Now section with the PHASE and the feature which is great (I would like to see exactly this above the actual terminal so I can see this on all pages) but this needs to change to something else if we are doing something else ... review and suggest approach."
>
> "2. A but I would like to discuss the actual content before it gets implemented and do not want to duplicate the content already on the screen."
>
> "the goal was to show the underlying agents and what they were doing as well and this doesn't feel like it does. Although this depends, does or could a sub-agent work on other sub-tickets? In which case I would like to see exactly what the agent is actually working on."
>
> "1. yes (let's start with 4 for now) 2. the row needs to show the tickets it reads, writes and creates (as it happens) 3. not sure what this means, if this means that we duplicate information then no."
>
> "1. agree, meters in the panel 2. yes 3. your suggestion"
>
> Edwin, 2026-10-25, in project-os-cockpit.
>
> "This is not working for me, I expected a row per agent where each agent shows the tickets they are working on. Also, each agent should keep track of the context size, cold/warm and the $value like previously. The CI/CD links can maybe be shown somewhere else ???"
>
> Edwin, 2026-10-26, after the restart. The full prompts are in `source:`.

## Scope

**In:**

- **Line 1, the trail.** `phase ▸ feature ▸ task`, or `phase ▸ issue`, each with its title and status chip, drawn the way the overview's Now band draws it (`buildFocusBand`, `renderer.ts`). When the Now item is not the snapshot's focus item, a dim `focus is FEAT-0024 ↗` tag follows it and opens the focus item.
- **One row per worker.** The main session first, then one row per running agent. At most 4 rows are visible; a fifth worker turns the last line into `+N more`, and the ▾ detail panel lists all of them.
- **What a row shows.** The worker's kind (`main`, `planner`, `independent-reviewer`, …) and the tickets it reads, writes and creates, updated as each call happens. An agent row also shows the call it runs now, because the terminal folds an agent's calls into one line. The main row does not, because the terminal already shows the main loop's call.
- **A finished agent** keeps its row for about a minute, marked done, then the row goes.
- **Another phase or feature.** When an agent's tickets belong to a phase or feature other than the trail's, its row says so, for example `in PHASE-016`.
- **Tests and CI move to the top bar** (TASK-0700, Edwin 2026-10-26: "The CI/CD links can maybe be shown somewhere else"). They are drawn as FEAT-0162 draws them, at the right-hand end of the top bar: a test run's progress while it runs and its result for 10 minutes after; CI while it runs or after it failed.
- **The state dot stays**, without the words beside it.
- **Leaves the strip** (decision 3): the last prompt text, the session-state words, the wrong-model warning, the validator error count, the review-stale count, the needs-you counts for this project and for other projects, the uncommitted and unpushed counts, and the routing hint.
- **Each row's meters** (decision 7): every worker row ends with that worker's context size, cache state and cost. The main session's come from Claude Code's statusline reading and its transcript; each agent's from its own transcript. The weight meter goes: its token count is in the ctx and cache tooltips.
- **Notes read or written through a shell command** count on the row ([[TASK-0701-A-Note-Read-Or-Written-Through-A-Shell-Command-Counts-As-A-Ticket|TASK-0701]], Edwin 2026-10-26: "we need to track cat and grep as well"). A note named to `cat`, `grep`, `sed` and the other commands that read files is a read; a note that is the target of `>`, `>>`, `tee` or `sed -i` is a write. A recursive search over a folder names no note and counts none. This reverses the earlier Out item.

**Out:**

- A "make this the focus" button beside the focus tag. It was suggested in passing and not decided; file it if Edwin asks.
- Codex agents. Codex reports child agents, but no per-call agent ID; a Codex session gets a main row only.
- The overview. That is [[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On|FEAT-0164]], which uses the same Now item.
- Terminals that still show project-os's line after a relaunch. The template sync to project-os fbf672e (done 2026-10-25) covers the repos; Findings records one more cause.

## Decisions

1. **Option A, a Now band** (Edwin, 2026-10-25, prompt 2: "2. A"). It replaces FEAT-0162's project row and FEAT-0020's session row with one band of a trail line and worker rows.
2. **Which item the trail shows** (planner's proposal in the thread, which Edwin accepted with prompt 4). The Now item is the ticket the main session last edited during its current prompt that is not done. If there is none, it is the ticket the main session last edited. If there is none of those either, it is the snapshot's focus item. Edits made by agents do not move the trail; agents have their own rows.
3. **What leaves the strip, and the meters** (Edwin, 2026-10-25: "1. agree, meters in the panel"). *The meters part is reversed by decision 7.* Everything in the Leaves list above goes, because the window already shows it: the last prompt is in the terminal; the session state is in the rail dot, the left pane's Needs you list and the terminal; the wrong-model warning is in project-os's warning row in the terminal; validator errors are on the rail badge and in the right pane; needs-you counts are on the top-bar badges and in the left pane; uncommitted and unpushed counts are in the left pane; the routing hint is meant for the model. The four meters move into the ▾ panel.
4. **At most 4 worker rows** (Edwin, prompt 4: "let's start with 4 for now").
5. **A row shows the tickets it reads, writes and creates, as it happens** (Edwin, prompt 4). The main row shows no current call (Edwin, prompt 4: "if this means that we duplicate information then no").
6. **Planner's defaults for strip items the decisions do not name.** Open to dispute; none changes the work much.
   - The `undocumented` chip (TASK-0125) stays on the main row. Nothing else in the window shows it.
   - The queue button stays on the main row. It is a control, not a repeated fact.
   - The rate-limit pip (FEAT-0031) moves into the panel with the other meters.
   - The in-flight boxes (FEAT-0038) are replaced by the main row's tickets. Both list the notes worked in the current prompt, so keeping both would repeat them.
   - The agent's name (`claude`, `codex`) stays on the main row beside `main`.
   - The agent chip `2 independent-reviewer` (TASK-0689) goes. The agent rows replace it.

7. **Each row carries its own meters, and the test run and CI move to the top bar** (Edwin, 2026-10-26, quoted above). This reverses decision 3's "meters in the panel": the main row shows ctx, cache and cost again, and each agent row shows its own, read from the agent's transcript (`<session>/subagents/agent-<id>.jsonl`). The test run and CI go to the right-hand end of the top bar, still on every page. Line 1 is the trail alone. Built by [[TASK-0700-Each-Worker-Row-Shows-Its-Context-Cache-And-Cost-And-CI-Moves-To-The-Top-Bar|TASK-0700]].

## Acceptance Criteria

1. With a workspace open, line 1 of the strip shows the trail for the Now item: phase, then feature and task, or phase and issue, each with its title and status chip. Clicking an element opens its note.
2. When the main session edits a ticket that is not done, the trail moves to it within a few seconds. An edit made by an agent does not move the trail.
3. When the Now item is not the snapshot's focus item, a dim `focus is <ID> ↗` tag follows the trail and opens the focus item. When they are the same, there is no tag.
4. With no live session, the trail shows the snapshot's focus item, and only the main row's place is empty.
5. The main session has one row. It names `main` and the agent, and lists the tickets the main session read, wrote and created during the session, newest first, each marked read, written or created. It shows no current call.
6. Each running agent has one row. It names its kind, lists the tickets that agent read, wrote and created, and shows the call it runs now. A ticket an agent touches appears on that agent's row and not on the main row.
7. A ticket an agent creates is marked created, and this holds for an agent with `isolation: worktree` whose file is outside the docs root.
8. No more than 4 worker rows are visible. A fifth worker shows `+N more`, and the ▾ panel lists every worker.
9. A finished agent's row stays for about a minute, marked done, and then goes.
10. An agent whose tickets belong to another phase or feature than the trail's says so on its row.
11. A test run and CI appear as FEAT-0162 criteria 3 and 4 describe, at the right-hand end of the top bar and not on the band (decision 7).
12. The strip shows none of the items in decision 3's list. Every worker row ends with that worker's context size, cache state and cost: the main row from the session, an agent row from the agent's transcript, as a percentage on the session's model and in tokens on another. The ▾ panel shows no meters (decision 7).
13. `/api/cockpit/sessions` and `/api/cockpit/state` keep every field they serve today with the same meaning, so Deck reads them unchanged.

## Findings

- **The sidecar already tracks each agent, but not what it touches** (checked 2026-10-25). `agent_hooks.py` keeps each agent's ID, kind, the Agent call's description and its oldest open call (`_track_work_locked`, `_work_view`, ISS-0327 and TASK-0689). `_record_file_locked` (around line 344) credits every edit to the session and ignores `agent_id`. The cockpit plugin sends `agent_id` with every PreToolUse an agent makes (`desktop/plugin/claude-code/hooks/register.ts`, `preToolUsePayload`). As a result an agent's edits today also move the session's in-flight boxes (`activeWorkItemId`, `renderer.ts`).
- **PostToolUse may not carry the agent.** The plugin forwards `classic.PostToolUse` in Claude Code's stdin shape, and only `tool.call` is known to name the agent. TASK-0690 records at PreToolUse, and pairs a PostToolUse with it through `tool_use_id`.
- **Reads are not recorded today.** Only edit tools are (`_EDIT_TOOLS`). TASK-0690 adds Read and NotebookRead. A read made through Bash, such as `cat` or `rg`, is not visible as a file read. This is a known limit, not a promise. *(2026-10-26: TASK-0701 reads the `Bash` command for the notes it names, so this limit is gone except for a recursive search over a folder.)*
- **"Created" can be told at PreToolUse.** A Write to a path that does not exist yet is a creation. A Codex `apply_patch` with `*** Add File:` is a creation too.
- **A worktree agent edits outside the docs root.** An agent started with `isolation: worktree` writes to another checkout, so a match on the docs path misses it. Matching on the note ID in the file name, such as `TASK-0683` in `TASK-0683-….md`, catches it.
- **Two agents of the same kind started together may swap descriptions.** This caveat from TASK-0689 still holds; the tickets are keyed by agent ID and are not affected.
- **No live agent was watched.** The plugin's `agentId` path is covered by its own tests (52 pass), not by an observed session.
- **Terminals that still show the line after a relaunch.** Every terminal runs inside tmux, and tmux keeps a session's environment from when it was created. A tmux session started before 2026-10-24 lacks `PROJECT_OS_NO_LINE=1` and keeps the line until it ends (the capability register, `shell.terminal`). Reopening the app reattaches to that session. Ending the tmux session once clears it. This is a likely cause beside the template sync; it was not reproduced.

## Impact analysis (2026-10-25)

Checked: [[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands|FEAT-0162]] (decisions 1 and 4, criteria, [[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model|TASK-0687]]), [[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt|FEAT-0157]], [[FEAT-0020-Agent-Activity-Surfaces|FEAT-0020]], [[FEAT-0031-Ambient-Status-Consolidation|FEAT-0031]], [[FEAT-0038-Console-Progress-Rail|FEAT-0038]], [[REQ-0019-Agent-Fleet-Visibility|REQ-0019]], [[DES-0015-The-Cockpit-In-Layers|DES-0015]], PHASE-046's exit criteria, and the capability register.

1. **FEAT-0162 is narrowed, and its walk is not yet done.** FEAT-0162 is `doing` and [[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI|TST-0098]] has not been walked. This feature removes the project row's focus item with phase (FEAT-0162 criterion 1, replaced by the trail), its needs-you counts (criterion 2), the wrong-model warning in the strip (criterion 10) and the routing hint (criterion 11). Those four criteria retire when TASK-0692 lands. Criteria 3, 4, 6, 7, 8 and 9 still hold: the test run, CI, no line in cockpit terminals, the line outside the cockpit, the loopback route and the two commands. Resolution: Edwin's answer to question 1 is the resolution, as FEAT-0162's own request resolved FEAT-0157. Walk only TST-0098's steps for the criteria that still hold; TST-0099 covers what replaces the rest.
2. **The wrong-model warning in the strip is reversed.** TASK-0687 added it, and FEAT-0162 decision 1 says the warning is "repeated in the strip". Edwin's decision 3 drops it, because project-os's warning row in the terminal still draws it. The sidecar's `model_warning` field stays, so Deck and the `cockpit` CLI keep it.
3. **PHASE-046's exit criterion about the strip.** It promises "the agent strip above the terminal shows the focus item, the needs-you counts, a test run as it runs and CI". The focus item becomes the trail and the needs-you counts leave. TASK-0693 rewrites the criterion; the phase note marks it now.
4. **FEAT-0020 and FEAT-0038, behaviour change.** The session row and the in-flight boxes are replaced. TST-0064 ("session visible while it runs") is the check to re-read in TASK-0693. The session-level lists (`files`, `work_notes`, `work_ts`) keep counting agents' edits, so FEAT-0038's data and Deck do not change (TASK-0690, assumption 1).
5. **FEAT-0031, one status surface per scope.** It moved coarse agent state into the strip and gave the strip a rate-limit pip. The dot stays and the pip moves into the panel. Not a conflict.
6. **REQ-0019.** It says the agent strip "remains in chrome" as ambient status. It still does. Not a conflict.
7. **DES-0015, direction agrees.** That proposed design moves cost, context and cache out of the strip; decision 3 does the same. DES-0015 stays `proposed` and nothing here builds it.
8. **The capability register.** `shell.agents.strip` and `shell.agents.project-row` are rewritten, and `api.read.agents` gains the new fields. TASK-0693 does this in the change note's commit.

No requirement conflicts.

## Risk scan (2026-10-25)

No trigger applies. No new external dependency, environment variable, path, long-running step or credential. The new fields carry note IDs and paths only, on the same loopback-only session routes. Recording reads means one more record per Read call, kept bounded like the session's file list (TASK-0690).

## Verification

Proved 2026-10-25 by tests and by screenshots of a separate Electron instance against a scratch sidecar fed a scripted session (TASK-0692, Verification). [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]], the walk on a real session in Edwin's window, has not been done, so the feature stays `doing`. Python tests are in `tests/test_now_trail.py` (N) and `tests/test_session_tickets.py` (S); renderer tests are in `desktop/tests/now-band.test.mjs` (B) and `project-row.test.mjs` (P).

| # | Proved by | Still for the walk |
|---|---|---|
| 1 | N `test_the_ticket_written_this_prompt_is_the_now_item` (phase, parent and item with titles and statuses); B "the trail is phase, parent and item"; drawn with titles and statuses at four widths. | Clicking each element: TST-0099 step 7. |
| 2 | N `test_the_newest_write_wins_and_a_read_never_chooses`, `test_an_agents_later_write_does_not_choose`, `test_an_agents_edit_does_not_move_the_now_item` (through the tracker). The band redraws on each hook event, 300 ms after it, as the strip did. | "Within a few seconds" on a real session: TST-0099 step 2. |
| 3 | N `test_off_focus_work_names_the_focus_item`; B "the trail …" (no tag while on the focus item); seen at 1800 px. | Clicking the tag: TST-0099 step 7. |
| 4 | N `test_with_no_write_the_focus_item_is_the_now_item`; B "a session that is not live has no worker rows". | TST-0099 step 1. |
| 5 | B "each worker's tickets are on its own row" (newest first, grouped created, wrote, read) and "the main row names no call"; S `test_the_main_session_reads_writes_and_creates`; seen. | TST-0099 step 2. |
| 6 | S `test_an_agents_calls_are_its_own_and_not_the_main_sessions`; B "each worker's tickets …" (an agent's ticket never on the main row; a mutation putting it there fails); seen with four agents. | TST-0099 step 4. |
| 7 | S `test_a_write_to_a_note_that_exists_is_a_write_not_a_create`, `test_a_note_in_one_of_this_repos_worktrees_is_a_ticket`, `test_a_codex_patch_adds_and_updates_tickets`. | The planner's created note: TST-0099 step 4. |
| 8 | B "at most four rows" (four, five and six workers); seen with six workers, `+3 more`, and the panel listing all six. | TST-0099 step 5. |
| 9 | S `test_a_stopped_agent_is_served_for_a_minute_and_then_not`; B "a stopped agent stays a minute" (and when the band redraws); seen: a done row present, then gone a minute later. | TST-0099 step 6. |
| 10 | N `test_an_agent_in_another_phase_is_named_and_one_on_the_trail_is_not` (an agent touching the trail is not named); B "an agent working in another phase says so"; seen (`in PHASE-016`, `in FEAT-0162`). | TST-0099 step 4. |
| 11 | P "the row keeps only the test run and CI", "a finished run is red …", "the row is read more often …"; B "line 1 holds the trail alone; the test run and CI are at the right of the top bar" (TASK-0700); seen at the right of the top bar at 1400 px (`CI ✗ link-check 65c6de9`). | TST-0098 steps 2 to 5 and 11. |
| 12 | B "the dropped items are gone", "the main row carries ctx, cache and cost, and the panel none of them", "an agent row's meters …", "each agent row carries that agent's meters …" (TASK-0700); `tests/test_agent_meters.py` (7: the transcript's path, context, a percentage only on the session's model, each turn priced once, the incremental read, no transcript, the state route); seen with three agents, one on another model (`ctx 190k`) and one stopped (`cold`). The rate-limit pip left the strip in FEAT-0035 for the left pane's account budget block. | TST-0099 steps 2, 4, 5 and 8. |
| 13 | No field was removed or renamed: the sidecar diffs only add `tickets`, `agents_done` and `now` (and `title`/`status` on tickets in `/api/cockpit/state`). The full Python suite, including every earlier session-route test, passes: 2345 passed, 13 skipped. S `test_the_session_lists_keep_counting_an_agents_edits`. | Deck's adoption table: no change needed. |

Change note: [[CHG-20261025-The-Strip-Above-The-Terminal-Shows-What-Each-Worker-Is-Working-On]]. The register's `shell.agents.strip`, `shell.agents.project-row`, `api.read.agents` and `api.read.state` rows gained dated lines in the same commit.

## Links

- Phase: [[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]
- Narrows: [[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]
- Shares the Now item with: [[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]
- Tasks: [[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]], [[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]], [[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]], [[TASK-0693-The-Now-Bands-Promises-Are-Proved-And-The-Register-Updated]]
- Acceptance: [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]
- Code: `src/project_os_cockpit/agent_hooks.py`, `src/project_os_cockpit/server.py` (`/api/cockpit/sessions`, `/api/cockpit/state`), `desktop/src/renderer/index.html` (`#project-row`, `#agent-strip`, `#agent-strip-detail`), `desktop/src/renderer/renderer.ts`, `desktop/src/renderer/project-row.ts`, `src/project_os_cockpit/project_row.py`, `desktop/plugin/claude-code/hooks/register.ts`

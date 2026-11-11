---
type: "[[feature]]"
id: FEAT-0167
aliases: ["FEAT-0167"]
title: "Each worker has a card in the right pane on every page, showing what it is doing, the tasks of its feature as squares and the notes it touched last, in place of the band above the terminal"
status: doing
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source:
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], sections 'The squares', 'The right pane, workers' and 'Where the data comes from', and plate 3"
  - "Edwin 2026-10-26, opening the redesign: 'I need to have more information about what is happening now, I mean really around what notes the agents are working on.'"
  - "Edwin 2026-10-26, accepting DES-0017: 'I am happy, please write up the design and then split up the build into tasks'"
goal: "Below the context in the right pane, on every page, one card per worker shows its context ring, name, model and cost, what it is doing now and for how long, the tasks of its feature as squares, and the two or three notes it touched last. A finished agent fades, and the worker that comes next has a dashed card saying what it will do and what it waits for. The band above the terminal goes."
requirements: []
tasks:
  - "[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]"
  - "[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]"
  - "[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]"
  - "[[TASK-0706-The-Sidecar-Names-The-Worker-That-Comes-Next]]"
  - "[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]"
  - "[[TASK-0720-The-Sidecar-Stops-Reading-Claudes-To-Do-List]]"
  - "[[TASK-0723-A-Selected-Card-Shows-It-Is-Selected-While-Its-Prompt-Is-Held]]"
  - "[[TASK-0731-Session-Details-Open-Under-The-Worker-Cards]]"
  - "[[TASK-0732-A-Session-Waiting-For-You-Still-Counts-As-Running]]"
  - "[[TASK-0733-A-Click-On-A-Worker-Card-Is-Not-Lost-To-A-Redraw]]"
  - "[[TASK-0734-The-Next-Worker-Card-Selects-Like-The-Others]]"
  - "[[TASK-0748-An-Agent-Stays-Listed-When-It-Compacts-And-A-Missing-One-Is-Added-Back]]"
  - "[[TASK-0750-A-Stop-From-An-Agent-Nobody-Saw-Start-Draws-No-Card]]"
  - "[[TASK-0809-A-Worker-Card-Says-When-Its-Issue-Waits-On-Your-Check]]"
  - "[[TASK-0813-A-Worker-Cards-Cold-Word-Follows-The-Clock]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
design: "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
  - "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"
  - "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input]]"
  - "[[REQ-0019-Agent-Fleet-Visibility]]"
---

# Each worker has a card in the right pane

Each worker (the main session, or an agent it started) gets a card in the right pane, below the context, on every page. The cards replace the band above the terminal that [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]] built, and add two things the band never had: the tasks of the worker's feature as squares and the worker that comes next. The layout is [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]]'s plate 3. The acceptance check is [[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane|TST-0103]].

Terms used in this note:

- **The worker's feature**: the feature of the note the worker is on. Line 3 shows its tasks.
- **Square**: one note drawn as the overview draws it (DES-0004). Its colour is the note's type, its fill the note's status, and a ring in a worker's colour marks the worker on it now (DES-0017, "The squares").
- **Next worker**: the worker the lifecycle of the item in focus calls for next, before it has started.

## Goal

The band above the terminal names the tickets each worker touches, but only as a line of text, only above the terminal, and with nothing about what the worker plans to do. Edwin wants to see "what notes the agents are working on" without reading. The card gives each worker four lines in a fixed place on every page, with the plan drawn as squares.

## Scope

**In:**

- One card per worker, main first, then the agents in the order they started. The same card on every page.
- **Line 1:** a context ring showing how full the worker's context window is, its name, its model and its cost so far, from the meters [[TASK-0700]] serves.
- **Line 2:** what it is doing now and for how long, for example "Editing FEAT-0163 · 2 min". When it waits on a permission prompt, the line reads "Waiting for your permission · Bash" in red and the card gets a red outline.
- **Line 3:** the tasks of the worker's feature as squares, in the feature's order, drawn as the overview draws its squares (DES-0004, decision 6), with the worker's own item ringed. A worker on an item with no feature sees its phase's features and loose items (decision 7).
- **Line 4:** the two or three notes it touched last, one row each: an icon for read, edited or created, the ID in its type's colour, the title, and how long ago. Clicking a row opens the note.
- On the overview, clicking a card selects it, and the context above shows that worker's note ([[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page|FEAT-0166]]).
- A finished agent's card fades and stays until Edwin's next prompt.
- The next worker has a dashed card whose line 2 says what it will do and what it waits for, for example "Reviews FEAT-0163 once you have run TST-0099".
- Each worker keeps one colour everywhere: main blue, planner orange, Explore purple, the independent reviewer teal.
- The band above the terminal (`#now-band`) goes, and the terminal sits directly under the centre.
- The sidecar names the note each worker is on, by the Now item's rule, and serves the squares of that note's feature per worker on `/api/cockpit/state` (new, TASK-0705).
- The sidecar names the next worker from the focus item's lifecycle and serves it on `/api/cockpit/state` (new).

**Out:**

- The squares on the overview's phase rows and the "Now, in detail" cards. Those are [[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|FEAT-0168]]; they reuse this feature's square drawing.
- Claude Code's own to-do list. Edwin chose not to use it (decision 7); TASK-0720 removed TASK-0704's reader.
- Changing how the tickets a worker touches are recorded. [[TASK-0690]] and [[TASK-0701]] did that and it stays.
- Answering a permission prompt from the card. The projects panel does that ([[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers|FEAT-0169]], with [[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit|FEAT-0159]]'s buttons).

## Decisions

1. **The layout is DES-0017's**, accepted by Edwin on 2026-10-26.
2. **The band goes in the same task that draws the cards** (planner). Otherwise the cockpit would show each worker twice for a while.
3. *(Superseded 2026-10-27 by decision 7.)* **A to-do entry's state comes from the task tool's own status field** (planner). Claude Code's to-do entries carry pending, in progress and completed. Red ("waiting on you") is not a to-do state; it comes from a permission prompt held for that worker, and marks the entry in progress.
4. **The next worker follows one rule for now** (planner, from DES-0017's one example). A feature in focus at `review`, or whose tasks are all done with no review verdict, gets the independent reviewer; if its manual acceptance check is not `passing`, the card says it waits for Edwin to run it. Any other state names no next worker. Open question 1 asks whether Edwin wants more rules.
5. **Colours for other agent types** (planner). DES-0017 names four. Any other agent type takes a colour from a fixed list of further tokens in start order, kept for that worker everywhere it appears.
6. **The squares are the overview's squares** (Edwin, 2026-10-27: "we agreed on the sizes and the square colours previously and now you seem to introduce yet another set of colours and styles for the same set of states? Can you make sure to reuse the already agreed solution currently … in the overview page?"). DES-0017 first gave them green, blue, hollow and red fills, a second colour code beside [[DES-0004-Attention-In-The-Squares|DES-0004]]'s. Every square in this feature reuses the overview's drawing instead: colour for type, fill for state, a corner dot for waiting on you, and the overview's sizes. DES-0017's "The squares" is amended to match.
7. **Line 3 shows the tasks of the worker's feature, read from the notes, not Claude Code's to-do list** (Edwin, 2026-10-27: "We don't want the claude todo list but can we create a to-do list ourselves either inferring it from the tasks in the feature and features in the phase or create a separate one?", then "yes, go ahead with A and the three steps"). A square is always a note. The note a worker is on follows the Now item's rule, extended to agents; a worker that only read notes is on the one it read most. A worker on a task or a feature sees the feature's tasks; one on an item with no feature sees its phase's features and loose items; one on no note shows none. Steps inside one task do not show. DES-0017 is amended to match, and open question 3 is answered.

## Acceptance Criteria

1. The right pane shows one card per worker below the context on every page, main first, then agents in start order.
2. Line 1 shows a context ring, the name, the model and the cost; the values equal what `/api/cockpit/state` serves for that worker.
3. Line 2 says what the worker does now and for how long; a worker blocked on a permission prompt reads "Waiting for your permission · <tool>" in red, and its card has a red outline.
4. Line 3 shows the tasks of the worker's feature as squares in the feature's order, drawn as the overview's squares are: coloured by type, solid when done, an inverted pulsing fill when in progress, hollow when not started, 9 px, with the worker's own item ringed. A square follows its note's status within a few seconds of the note changing. A worker on an item with no feature sees its phase's features and loose items; a worker on no note shows none.
5. Hovering a square names its note; clicking it opens the note.
6. Line 4 shows the last two or three notes touched, each with read, edited or created, the ID, the title and the age; clicking a row opens the note.
7. On the overview, clicking a card switches the context above to that worker's note.
8. A finished agent's card fades and stays until the next prompt, then goes.
9. With a feature in focus waiting for review, a dashed card for the independent reviewer says what it will do and what it waits for.
10. A worker has the same colour on its card and everywhere else it appears.
11. The band above the terminal is gone and the terminal sits directly under the centre.

## Findings

- **The data mostly exists.** `/api/cockpit/state` serves the workers, the tickets each one reads, writes and creates (TASK-0690, TASK-0701), the Now item (TASK-0691) and each worker's meters (TASK-0700). `agent_hooks.py` attributes each PreToolUse call to its worker through `agent_id` (around line 583).
- **The to-do list is new.** No code reads Claude Code's task tools today (`grep TodoWrite` finds nothing). Which tool names and input shape the installed Claude Code sends must be read from a real PreToolUse payload first; TASK-0704 starts there. [[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input|RISK-0014]] records that the shape can change. *(2026-10-27: no longer used; decision 7, and RISK-0014 is closed.)*
- **The band** is `#now-band`, laid out in `renderer.ts` around line 15838 from `now-band.ts`. Its rows' content moves to the cards; whatever of `now-band.ts` the cards can reuse is kept.
- **Permission prompts held per worker** are FEAT-0159's; the card only reads whether one is held.

## Impact analysis (2026-10-26)

Checked: [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]] and [[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands|FEAT-0162]] (the band and its project row), [[REQ-0019-Agent-Fleet-Visibility|REQ-0019]] (agent detail on one dedicated screen), [[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit|FEAT-0159]], and the capability register's band rows.

1. **FEAT-0163 is `doing` and waits for Edwin to run [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]] on the band this feature removes.** If TASK-0703 lands first, TST-0099 can no longer be run. Open question 2.
2. **FEAT-0162** also waits for [[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI|TST-0098]], whose subject, the strip's project row, FEAT-0163 already narrowed and this feature removes. Same question.
3. **REQ-0019** asks for agent detail on one screen across workspaces (`~agents`). The cards are per project and do not replace that screen. Consistent.

No requirement conflicts.

## Risk scan (2026-10-26)

One trigger applies: the to-do list depends on the input format of Claude Code's task tools, an external contract this repository does not control. Recorded as [[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input|RISK-0014]]. No new environment variable, path, long-running step or credential.

## Open questions

1. **Should the next worker follow more rules than the review one?** For example, the planner when the focus feature has no tasks, or main when the focus task is `backlog`. Default: the review rule only, as DES-0017 states it. TASK-0706 builds the default.
2. **Answered 2026-10-26: retire them.** Edwin: "amend ADR-0044, retire the band tests, and start TASK-0702". TST-0098 and TST-0099 are retired, never run, and FEAT-0162 and FEAT-0163 close on their automated tests and a review. The question was: **Should Edwin run TST-0099 (and TST-0098) before the band goes?** Options: (a) Edwin runs them on the current build, then FEAT-0162 and FEAT-0163 close after their reviews, and TASK-0703 removes the band after that; (b) TASK-0703 goes ahead, TST-0098 and TST-0099 are retired, and FEAT-0162 and FEAT-0163 close on their automated tests and review with the band recorded as replaced. Recommendation: (a) if Edwin can run them this week, because both features were built and reviewed against those checks; otherwise (b). TASK-0702 does not wait on this; TASK-0703 does.
3. **Answered 2026-10-27: no; infer the list from the notes.** Edwin: "We don't want the claude todo list", then "yes, go ahead with A" (decision 7). The question was: **Should the cockpit's terminals turn Claude Code's to-do tools on?** Found by TASK-0704 on 2026-10-27: in Claude Code 2.1.311 a session has no to-do tool unless `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` is set, and only 1 of 460 saved sessions ever had one. Until something sets it, line 3 of every card shows the notes the worker touched, never a to-do list. Options: (a) the shell sets the variable in the terminals it opens, so every Claude session started in the cockpit keeps a to-do list, which also changes how Claude works in those sessions; (b) Edwin sets it himself in `~/.claude/settings.json` (`env`), for every session on this machine; (c) leave it off, and line 3 shows the notes touched. Recommendation: (a), because the cards were designed around the list and the change stays inside the cockpit. TASK-0705 does not wait on this; it draws both cases.

## Verification

TASK-0703 is done (2026-10-27, [[CHG-20261027-Each-Worker-Has-A-Card-In-The-Right-Pane-And-The-Band-Above-The-Terminal-Is-Gone]]): criteria 1, 2, 3, 6, 7, 10 and 11 are built, with renderer tests in `desktop/tests/worker-cards.test.mjs`. TASK-0704 (2026-10-27, [[CHG-20261027-The-Sidecar-Keeps-Each-Workers-To-Do-List]]) served each worker's Claude Code to-do list, and TASK-0720 retired it the same day ([[CHG-20261027-The-Sidecar-Stops-Reading-Claudes-To-Do-List]], decision 7). TASK-0705 is done (2026-10-27, [[CHG-20261027-A-Worker-Cards-Third-Line-Shows-The-Tasks-Of-Its-Feature]]): criteria 4 and 5 (the squares) are built, with Python tests in `tests/test_worker_squares.py` and renderer tests in `desktop/tests/worker-cards.test.mjs`. TASK-0706 is done (2026-10-27, [[CHG-20261027-The-Sidecar-Names-The-Worker-That-Comes-Next]]): the sidecar names the next worker as `next_worker` on `/api/cockpit/state`, by decision 4's rule, with Python tests in `tests/test_next_worker.py`. TASK-0707 is done (2026-10-27, [[CHG-20261027-A-Finished-Agent-Stays-Until-The-Next-Prompt-And-The-Next-Worker-Has-A-Dashed-Card]]): criteria 8 and 9 are built, and every task is done.

Each criterion and what proves it. These are automated tests; the walk on screen is [[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane|TST-0103]], which Edwin has not run yet.

- [x] 1. One card per worker, main first, then agents in start order: `desktop/tests/worker-cards.test.mjs`, "main comes first, then the running agents in the order they started, then the ones that just finished".
- [x] 2. Line 1's ring, name, model and cost, from `/api/cockpit/state`: `desktop/tests/worker-cards.test.mjs`, "line 1: the ring for the context, the name, the model and the cost".
- [x] 3. Line 2 and the held permission prompt in red with a red outline: `desktop/tests/worker-cards.test.mjs`, "line 2: what the worker does now and for how long" and "a held permission prompt makes line 2 red and outlines the card".
- [x] 4. Line 3, the feature's tasks as the overview's squares, the worker's own note ringed, following its note: `tests/test_worker_squares.py` (11 tests, among them `test_a_worker_on_a_task_gets_its_features_tasks_in_order`, `test_a_square_is_the_overviews_square_for_the_same_note` and `test_a_worker_on_an_issue_in_a_phase_gets_the_phases_features_and_loose_items`); `desktop/tests/worker-cards.test.mjs`, "a square on a card is the overview's square for the same note", "the ring is on the worker's own note and nowhere else" and "a square follows its note".
- [x] 5. Hover names a square's note; a click opens it: `desktop/tests/worker-cards.test.mjs`, "the ring is on the worker's own note and nowhere else, and hover says whose" and "a click on a square opens its note and does not select the card".
- [x] 6. Line 4, the three notes touched last, each opening its note: `desktop/tests/worker-cards.test.mjs`, "line 4 names the three notes touched last" and "every note ID on a card is in its type's colour".
- [x] 7. On the overview, a click on a card switches the context: `desktop/tests/worker-cards.test.mjs`, "a click on a card switches the context to that worker's note where no note is open".
- [x] 8. A finished agent fades and stays until the next prompt, then goes: `tests/test_session_tickets.py::test_a_stopped_agent_is_served_until_the_next_prompt`; `desktop/tests/worker-cards.test.mjs`, "a finished agent fades and stays until the sidecar drops it at the next prompt".
- [x] 9. With a feature waiting for review, a dashed card for the independent reviewer says what it will do and what it waits for: `tests/test_next_worker.py` (12 tests); `desktop/tests/worker-cards.test.mjs`, "the worker that comes next has a dashed card" and "no dashed card when the sidecar names no next worker".
- [x] 10. One colour per worker on its card and everywhere else: `desktop/tests/worker-cards.test.mjs`, "each worker has one colour", which also checks the context's dot.
- [x] 11. The band above the terminal is gone: `desktop/tests/worker-cards.test.mjs`, "the band above the terminal is gone, and the session's flags moved under the cards".

FEAT-0167 stays `doing` until Edwin walks TST-0103 after restarting the app, and until its independent review. With this repository's focus on FEAT-0167, the cards' own dashed card now says so: "Reviews FEAT-0167 once you have run TST-0103".

## Links

- Design: [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], plate 3
- Phase: [[PHASE-045-The-Cockpit-In-Layers]]
- Acceptance: [[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]
- Risk: [[RISK-0014-A-Workers-To-Do-List-Depends-On-Claude-Codes-Task-Tool-Input]]
- Code: `src/project_os_cockpit/agent_hooks.py`, `src/project_os_cockpit/agent_meters.py`, `/api/cockpit/state` in `server.py`, `desktop/src/renderer/renderer.ts` (`#now-band`, `renderRightPane`), `desktop/src/renderer/now-band.ts`

---
type: "[[feature]]"
id: FEAT-0168
aliases: ["FEAT-0168"]
title: "The overview lists the active phases in the left pane and shows in its centre what each worker is doing, where the workers are in the project, and the commits since the last push grouped by feature"
status: doing
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: "2026-11-11"
source:
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], sections 'The left pane, top', 'The centre, on the overview' and 'Where the data comes from', and plate 1"
  - "Edwin 2026-10-26, opening the redesign: 'things need to be simpler as discussed there is too much information on the screen (text is not neccesarily the right way to present things)'"
  - "Edwin 2026-10-26, accepting DES-0017: 'I am happy, please write up the design and then split up the build into tasks'"
goal: "A person opening a project's overview sees the active phases in the left pane, two lines each with the workers on them, and in the centre what each worker is doing now, which items of each phase the workers are on, and the commits since the last push grouped by feature. The six lifetime counters, the static focus card and the long commit lines leave the overview."
requirements: []
tasks:
  - "[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"
  - "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]"
  - "[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]"
  - "[[TASK-0712-The-Sidecar-Groups-The-Commits-Since-The-Last-Push-By-Feature]]"
  - "[[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature]]"
  - "[[TASK-0721-The-Since-You-Looked-Digest-Moves-To-The-History-Page]]"
  - "[[TASK-0722-The-Now-In-Detail-Cards-Share-The-Width-And-A-Phases-ID-Opens-Its-Page]]"
  - "[[TASK-0725-The-Overview-Icon-Opens-The-Project-Overview-From-A-Phase-Page]]"
  - "[[TASK-0727-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You]]"
  - "[[TASK-0749-A-Phases-Bar-Sits-Under-Its-Title]]"
  - "[[TASK-0808-The-Overview-Lists-Each-Open-Issue-That-Waits-On-Your-Check]]"
  - "[[TASK-0811-A-Built-Features-Acceptance-Test-Is-Owed-By-The-Release-Ledger]]"
  - "[[TASK-0812-An-Issue-That-Waits-On-You-Carries-The-Attention-Dot-On-Its-Square]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
design: "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
  - "[[FEAT-0052-History-Timeline]]"
  - "[[FEAT-0053-History-Navigation]]"
  - "[[REQ-0022-Overview-State-Above-History]]"
  - "[[ISS-0100-Rows-Are-Flex-Chains-Not-Columns]]"
  - "[[ISS-0101-Four-State-Fields-One-Counted-Twice]]"
---

# The overview shows the phases on the left and the workers in the centre

The overview is rebuilt as [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]]'s plate 1. The active phases move to the top of the left pane, and the centre shows three sections about the present: Now, in detail; Where the workers are; Since the last push. This replaces [[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On|FEAT-0164]], which is cancelled. The acceptance check is [[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|TST-0104]].

## Goal

Edwin finds the overview mostly lifetime numbers: six counters, a static focus card, a phase map with no sign of who is on what, and commit lines too long to read at a glance (DES-0017, "Problem"). After this feature the overview answers what is happening now and how far it has got, and drops what only describes the past.

## Scope

**In, the left pane's top on the overview:**

- Each active phase in two lines: the ID in its type's colour, the title, and a dot for each worker on the phase; then a progress bar and the percentage done.
- A phase that is nearly done adds a hint such as "1 item left · close out".
- A folded Planned line and a folded Completed line, each with today's open/close arrow, an uppercase name and a count. Opened, Planned lists every planned phase.
- What waits on you under each phase is [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For|FEAT-0165]]'s TASK-0698, drawn into these rows.
- On every other page the top of the left pane keeps today's navigator.

**In, the centre:**

1. **Now, in detail.** One card per worker that has an item. The card heads with the worker and the note it works on (a task for main, the feature being planned for the planner), then the note's title, then the tasks of the worker's feature as a checklist: one row per task with its square, ID and title, the worker's own item ringed, with the same squares as its worker card. While a permission prompt is held for the worker, its item's row says so in red. *(Amended 2026-10-27: the checklist was the worker's Claude Code to-do list; Edwin chose to infer it from the notes, FEAT-0167 decision 7.)* At a narrow width the cards stack.
2. **Where the workers are.** The squares of each phase a worker is on, one row each, with rings showing which worker is on which item. Clicking a phase in the left pane adds its row.
3. **Since the last push.** The count of commits not pushed and a Push button, then one row per feature: its ID, its number of commits, and the latest commit's subject. Commits whose message names no feature group as "no feature". The button is the existing push a person clicks, which refuses a remote that deploys.

**Leaves the overview:** the six lifetime counters, the static focus card (`buildFocusBand`), the phase section (`buildPhaseSection`) and the long commit lines.

**Out:**

- The waiting rows' rule and drawing: FEAT-0165.
- The worker cards in the right pane: [[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane|FEAT-0167]]. This feature reuses its square drawing (TASK-0705).
- The per-phase page (`~overview/<PHASE>`), unchanged.
- The History page and rail button ([[FEAT-0053-History-Navigation|FEAT-0053]]), unchanged; history stays reachable there.
- Pushing by itself. The cockpit still never pushes without a person's click.
- A full layout for narrow windows, which DES-0017 leaves out.

## Decisions

1. **The layout is DES-0017's**, accepted by Edwin on 2026-10-26.
2. **A worker is "on" a phase when the note it works on now belongs to it** (planner). For main that is the Now item ([[TASK-0691]]); for an agent it is the last ticket it wrote, or else the last it read. The phase comes from the note's `phase:`, or its parent's.
3. **A commit belongs to the feature its message names, or to the parent feature of a task it names** (planner). DES-0017 says "grouped by the IDs in each message"; most commits here name tasks rather than features. A commit naming two features counts under the first. One naming only an issue, a change note or nothing is "no feature".
4. **"Nearly done" means one or two items left** (planner). DES-0017 shows "1 item left · close out"; a phase whose items are all resolved but which is still `active` says "close out" alone.
5. **The Since you looked digest and the history tile leave the overview with the counters** (planner, open to dispute). DES-0017 gives the centre exactly three sections and moves the since-line onto the project card ([[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers|FEAT-0169]]). Open question 1.

## Acceptance Criteria

1. On the overview, the left pane's top lists each active phase in two lines: ID, title and worker dots; a bar and the percentage done. A nearly done phase adds its hint.
2. Planned and Completed are folded lines with a count; opened, Planned lists every planned phase.
3. The centre has three sections, in order: Now, in detail; Where the workers are; Since the last push.
4. Now, in detail has one card per worker with an item, headed by the worker and its note, with the note's title and the tasks of the worker's feature as a checklist, its own item ringed; while a permission prompt is held for the worker, its item's row says so in red.
5. Where the workers are shows one square row per phase a worker is on, each worker's ring on its item; clicking a phase in the left pane adds its row.
6. Since the last push shows the count, a Push button that refuses a deploy remote, and one row per feature with its ID, commit count and latest subject, plus "no feature".
7. The six counters, the focus card, the phase section and the long commit lines are gone from the overview.
8. A worker's dot, ring and card share its colour.
9. Every note ID is in its type's colour; none is link blue.
10. A project with no phase notes still shows a useful overview: the centre's three sections, with Where the workers are drawing the workers' notes without a phase row.

## Findings

- **Where the code is.** `renderProjectOverview` (`renderer.ts`, around line 4918) builds the focus band, the tiles, the phase section or the Now board, and the history tile; `buildFocusBand` (around 11486) and `buildPhaseSection` (around 11857) are the parts that leave. The left pane's top is the navigator; on the overview it gets the phase list instead.
- **The phases' items and statuses** are in the stats payload (`StatsPhase.features` and `loose`), which already draws today's phase squares.
- **Commits.** `/api/cockpit/commits` (`server.py`, around line 1618) serves recent commits, and `git_state.py` knows the upstream. Grouping by feature is new (TASK-0712).
- **The push** is `ipc/git.ts`, which refuses a deploy remote (`remoteKind`). The fleet roll-up already offers it (`shell.fleet.rollup`).

## Impact analysis (2026-10-26)

Checked: [[REQ-0022-Overview-State-Above-History|REQ-0022]] (state above history on the overview), [[ISS-0100-Rows-Are-Flex-Chains-Not-Columns|ISS-0100]] and [[ISS-0101-Four-State-Fields-One-Counted-Twice|ISS-0101]] (the phase row's columns and fields), [[FEAT-0052-History-Timeline|FEAT-0052]] and FEAT-0053 (history), FEAT-0036's Now board for projects without phases, the capability register's `shell.pages.overview`, and CLAUDE.md's rule that pushing is a person's click.

1. **REQ-0022** (implemented) requires the overview's state sections above its history sections. The new centre is all current state except Since the last push, which is last. Consistent, but its criteria cite sections that go (the focus band, the stat tiles); the change note records that they no longer exist.
2. **ISS-0100 and ISS-0101** settled the old phase rows' columns and fields. Those rows go; the left pane's rows are new and two lines each. No conflict.
3. **The Now board** for a project with no phases goes with the rest of the centre. Criterion 10 says what replaces it.
4. **Pushing.** The button is the existing click, so the rule holds.

No requirement conflicts.

## Risk scan (2026-10-26)

No trigger applies. The commit grouping reads `git log` against the upstream, which `git_state.py` already reads; it adds no dependency, variable, path or credential. It is bounded to commits not pushed, so it adds no long-running step.

## Open questions

1. **Do the Since you looked digest and the history tile leave the overview?** DES-0017 lists exactly three centre sections and says the counters, the focus card and the long commit lines leave; it does not name the digest or the history tile. Default: both leave, because the since-line is on the project card and history has its own page. TASK-0710 builds the default.
   - **Found 2026-10-27 (TASK-0710): the digest holds the only Caught up button.** Caught up is the one thing that moves the "since you looked" mark, and the project cards' since-line reads that mark (FEAT-0169 keeps the line). No task in DES-0017's build takes the button over, so removing the digest would leave every since-line growing for good. TASK-0710 removed the history tile and **kept the digest** until Edwin decides. Options: (a) keep the digest at the top of the overview while the mark is behind, as now; (b) move the digest and its Caught up button to the top of the History page, and let the project card's since-line open it; (c) make the since-line on the project card itself the Caught up control. Recommendation: (b), because the History page is where what happened is read, and the overview keeps DES-0017's three sections.
   - **Answered 2026-10-27 by Edwin: (b).** The digest and Caught up move to the top of the History page ([[TASK-0721]]), and the project card's since-line opens it ([[TASK-0715]]).

## Verification

[[TASK-0709]] (2026-10-27, [[CHG-20261027-The-Overviews-Left-Pane-Lists-The-Active-Phases]]) built criterion 1 and criterion 2: the active phases in two lines with their workers' dots, bars and hints, then the folded Planned and Completed lines. Criterion 9 holds for the phase list. Proved by `desktop/tests/phase-list.test.mjs`. The centre's sections (criteria 3 to 7 and 10) and the click's row (criterion 5) are TASK-0710 to TASK-0713's.

[[TASK-0710]] (2026-10-27, [[CHG-20261027-The-Overviews-Centre-Opens-On-Now-In-Detail]]) built criterion 4, the first of criterion 3's sections: one card per worker on a note, its feature's tasks as a checklist, its own item ringed and a held prompt in red. Criterion 7 is met: the counters, the focus card, the phase section and the History tile's long commit lines are gone. The Since you looked digest stays until open question 1 is answered. Proved by `desktop/tests/now-detail.test.mjs`.

[[TASK-0711]] (2026-10-27, [[CHG-20261027-The-Overview-Shows-Where-The-Workers-Are]]) built criterion 5 and the second of criterion 3's sections, and criterion 10's no-phase case: one row of squares per phase a worker is on, each worker's ring on its note; a click on a phase in the left pane adds its row. Proved by `desktop/tests/where-workers.test.mjs`.

[[TASK-0712]] (2026-10-27, [[CHG-20261027-The-Sidecar-Groups-The-Commits-Not-Pushed-By-Feature]]) built the data for criterion 6: `/api/cockpit/unpushed` groups the commits not pushed by the feature each subject names, under decision 3, with the total unknown when there is no upstream. On this repo 24 of 63 such commits are no feature, nearly all "Records the commit in the change note." Proved by `tests/test_unpushed_by_feature.py`.

[[TASK-0713]] (2026-10-27, [[CHG-20261027-The-Overview-Ends-With-Since-The-Last-Push]]) built criterion 6 and the third of criterion 3's sections. Proved by `desktop/tests/since-push.test.mjs`.

### Each criterion and its proof (2026-10-27)

1. **The active phases in two lines.** `desktop/tests/phase-list.test.mjs`, "each active phase is drawn in two lines, with its dots and its hint", "one or two items left says so, and none left says close out" and "a worker on a phase has a dot there".
2. **Planned and Completed folded, with counts.** `desktop/tests/phase-list.test.mjs`, "Planned and Completed are folded lines with a count, listing their phases when opened".
3. **Three centre sections, in order.** `desktop/tests/since-push.test.mjs`, "the section ends the centre", asserts `docView.replaceChildren(buildNowDetail(), buildWhereWorkers(), buildSinceLastPush())`; `now-detail.test.mjs` and `where-workers.test.mjs` assert the same line. Since [[TASK-0721]] nothing sits above them: the Since you looked digest moved to the History page.
4. **Now, in detail.** `desktop/tests/now-detail.test.mjs`: one card per worker on a note, the head, title and checklist, the own item ringed, the held prompt in red on its row or the title.
5. **Where the workers are.** `desktop/tests/where-workers.test.mjs`: one row per phase a worker is on, the rings, the click that adds and removes a row; `phase-list.test.mjs`, the click on the overview toggles rather than navigating.
6. **Since the last push.** `desktop/tests/since-push.test.mjs`: the count, the Push button, one row per feature and no feature last; a deploy remote never offered, with the reason on the section; a failed push said on the section. The grouping is `tests/test_unpushed_by_feature.py`.
7. **The counters, focus card, phase section and long commit lines are gone.** `desktop/tests/now-detail.test.mjs`, "the counters, the focus card, the phase section, the Now board and the History tile are gone"; `tests/test_surface_ownership.py::test_the_stat_tiles_are_gone_from_the_overview`.
8. **A worker's dot, ring and card share its colour.** All three read `--wc` from `data-colour`: `worker-cards.test.mjs` asserts a token per colour slot and the card's ring; `phase-list.test.mjs` the dot's `var(--wc)`; `now-detail.test.mjs` the card dot's slot; `where-workers.test.mjs` the ring's slot on the square.
9. **Every note ID in its type's colour, none link blue.** Each section's IDs are `ov-typed` with `data-type`, asserted in `phase-list.test.mjs`, `now-detail.test.mjs` (with no link class), `where-workers.test.mjs` and `since-push.test.mjs`; the no-feature row has no type.
10. **A project with no phase notes.** `desktop/tests/where-workers.test.mjs`, "a project with no phase notes shows the workers' notes as squares", including the wording that mentions no phase; `phase-list.test.mjs`, "a project with no phases draws no headings".

**Looked at 2026-10-27** on this repository, your-sudoku and obsidian-supernote-sync (no phase notes), in the live harness against each repository's own sidecar, in a separate Electron instance. All three drew the three sections from real data: this repository 65 commits not pushed in 11 groups, your-sudoku 68 in 12, obsidian-supernote-sync 38, all no feature. The harness has no Claude session, so the two worker sections showed their empty text; their drawn state is covered by the tests and a mock against the built stylesheet. The phase-less repository first read "No worker is on a phase" and told the reader to click a phase on the left; both texts were fixed before this commit.

[[TASK-0721]] (2026-10-27, [[CHG-20261027-The-Since-You-Looked-Digest-Moves-To-The-History-Page]]) carried out Edwin's answer to open question 1: the digest and Caught up moved to the top of the History page. Proved by `desktop/tests/digest-on-history.test.mjs`.

FEAT-0168 stays `doing` until Edwin walks [[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|TST-0104]] and the independent review is done.

## Links

- Design: [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], plate 1
- Phase: [[PHASE-045-The-Cockpit-In-Layers]]
- Replaces: [[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]] (cancelled)
- Acceptance: [[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]
- Code: `desktop/src/renderer/renderer.ts` (`renderProjectOverview`, `buildFocusBand`, `buildPhaseSection`), `src/project_os_cockpit/server.py` (`/api/cockpit/commits`), `src/project_os_cockpit/git_state.py`, `desktop/src/ipc/git.ts`

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-11-11 (user:edwin)
> Agents working in .claude/worktrees/agent-* folders record their activity in that worktree's own .cockpit/ folder instead of the project's. The cause is the global agent-state hook (installed in ~/.claude/settings.json for every repo): it stops at the nearest SNAPSHOT.yaml, and every worktree has one. your-trainer has 38 of these stray state files. So while agents work in worktrees, a project card can show 'waiting' when work is actually going on. Should I change the hook so it skips past .claud
> → Accept — option 1: Fix the hook (Recommended): Change the hook script the cockpit installs (app-settings.ts) to skip .claude/worktrees/, with a task note and tests. The installed copy updates when the cockpit next write

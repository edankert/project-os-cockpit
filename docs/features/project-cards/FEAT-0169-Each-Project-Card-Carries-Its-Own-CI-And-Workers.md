---
type: "[[feature]]"
id: FEAT-0169
aliases: ["FEAT-0169"]
title: "Each project card in the left pane carries its own workers, CI, test run and git state, the top bar holds only the page icons and search, and the footer shows usage"
status: doing
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source:
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], sections 'The top bar', 'The left pane, Projects', 'The footer' and 'Where the data comes from'"
  - "Edwin 2026-10-26, accepting DES-0017: 'I am happy, please write up the design and then split up the build into tasks'"
goal: "The projects panel at the bottom of the left pane shows permission prompts first, then one card per project with its workers and their cost, a summary of what they do, the since-line, and a health line with CI, the test run, files not committed, commits not pushed and whether the sidecar needs a restart. The top bar keeps only the page icons and the search box, and its badges count only what waits on you. The footer shows the sidecar's state, the route and the usage bars."
requirements: []
tasks:
  - "[[TASK-0714-The-Shell-Reads-Each-Projects-Health-Line]]"
  - "[[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health]]"
  - "[[TASK-0716-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]]"
  - "[[TASK-0717-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes]]"
  - "[[TASK-0724-The-Last-Active-Project-Is-First-And-The-Left-Edge-Is-Straight]]"
  - "[[TASK-0726-Each-Project-Card-Has-A-Status-Bar-On-Its-Left-Edge]]"
  - "[[TASK-0728-The-Project-Cards-Lose-The-Left-Bar-And-Get-The-Dot-Back]]"
  - "[[TASK-0729-Unopened-Projects-Show-CI-And-Their-Running-Session-From-Start-Up]]"
  - "[[TASK-0730-Opening-A-Project-Redraws-The-Projects-Panel-At-Once]]"
  - "[[TASK-0735-Projects-Are-Ordered-By-Their-Last-Change-Not-By-Being-Opened]]"
  - "[[TASK-0736-A-Project-Seen-Before-Its-Session-State-Is-Still-Placed-By-Its-Session]]"
  - "[[TASK-0737-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page]]"
  - "[[TASK-0738-Each-Project-Card-Has-A-Line-Around-It]]"
  - "[[TASK-0739-A-Permission-Prompt-Sits-In-Its-Project-Card-Under-Its-Worker]]"
  - "[[TASK-0740-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot]]"
  - "[[TASK-0741-An-Old-Reading-Is-An-Open-Grey-Dot-And-One-Missed-Read-Changes-Nothing]]"
  - "[[TASK-0742-A-Project-Card-Keeps-Its-Size-When-A-Project-Is-Opened]]"
  - "[[TASK-0743-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited]]"
  - "[[TASK-0744-The-Since-Line-Stays-When-A-Project-Is-Opened-And-At-Start-Up]]"
  - "[[TASK-0745-A-Cards-Dot-Pulses-While-Its-Session-Waits-For-You]]"
  - "[[TASK-0746-The-Footer-Shows-Usage-On-The-Left-And-The-Server-Only-When-It-Is-Not-Ready]]"
  - "[[TASK-0747-The-Projects-Panel-Has-A-Divider-You-Drag-Up-And-Down]]"
  - "[[TASK-0810-A-Project-Card-Counts-The-Issues-That-Wait-On-Your-Check]]"
  - "[[TASK-0814-A-Project-Cards-Dot-Stops-Pulsing-When-Its-Session-Goes-Cold]]"
  - "[[TASK-0815-An-Agent-In-A-Worktree-Lights-Its-Projects-Card]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
design: "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
---

# Each project card carries its own CI and workers

Each fact moves next to what it belongs to (DES-0017, rule 4). CI and the test run leave the top bar and go on their project's card. Permission prompts lead the projects panel, where they are seen from any project. The usage meters leave the left pane for the footer. The acceptance check is [[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers|TST-0105]].

## Goal

The top bar carries a red badge of 23 that counts commits not pushed, in the same red as the things waiting on Edwin, and it shows CI and the test run although each belongs to one project. The left pane's activity panel, today called "Needs you", is the part of the screen Edwin likes. This feature keeps that panel and gives each card more to say, so the top bar can go back to pages and search.

## Scope

**In, the projects panel at the bottom of the left pane, on every page:**

- **Permission prompts first.** Each names the worker, the command, how long it has waited and its project, with Allow and Deny ([[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit|FEAT-0159]]'s buttons). Prompts from every project show, whichever project is open.
- **One card per project:**
  - Line 1: the name, a dot per worker in its colour, the total cost of its workers, and today's ✕ dismiss.
  - Line 2: a summary of the workers, such as "3 workers · planner waiting for your permission"; for a project with no workers, the agent state, such as "Codex · turn finished, needs review · 6 min" or "idle since 11:40".
  - Line 3: today's since-line, for example "since you looked, 2 h: 3 tasks done · 1 needs you".
  - Line 4, the health line: CI, the live test run, files not committed, commits not pushed, and "restart to update" when the project's sidecar is older than the cockpit.
  - A failed CI run gives the card a red left edge; the open project's card has a blue outline; clicking a card opens that project, as today.
- "4 finished today · sessions ›" under the cards stays as it is.

**In, the top bar:** only the page icons and the search box. CI and the test run ([[TASK-0700]] put them there) leave. A page badge counts only what waits on Edwin on that page; the overview's badge for commits not pushed is removed.

**In, the footer:** the sidecar's state and the page's route on the left; Claude's 5-hour and 7-day usage and Codex's 7-day usage on the right, each a full bar with its percentage. The left pane's Usage block leaves.

**Out:**

- Which decisions count on the badges. That is [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For|FEAT-0165]]'s rule; this feature removes the push badge and the CI and test-run chips.
- The Tests page's live run and CI view ([[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run|FEAT-0161]]), unchanged.
- The worker cards in the right pane: [[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane|FEAT-0167]].
- The fleet roll-up page (`~agents`), unchanged.

## Decisions

1. **The layout is DES-0017's**, accepted by Edwin on 2026-10-26, including the footer, which he chose over the other footer options on the canvas.
2. **"Older than the cockpit" compares the sidecar's start time with the build time of the cockpit's bundled sidecar** (planner). The shell already knows both; TASK-0714 confirms which values exist and says so in its change note.
3. **The panel keeps its element** (`#ws-attention`) and gets a heading that is not "Needs you" (planner). DES-0017 calls it the projects panel; "Needs you" belongs to the waiting list in the left pane's top.

## Acceptance Criteria

1. Permission prompts lead the projects panel, each naming the worker, command, wait time and project, with Allow and Deny that work as FEAT-0159's do, whichever project is open.
2. Each project card has four lines as listed under Scope, and its values equal what that project's sidecar and the shell report.
3. A project whose last CI run failed has a red left edge; the open project has a blue outline.
4. A project whose sidecar is older than the cockpit says "restart to update" on its health line.
5. The top bar shows only the page icons and search: no CI, no test run.
6. No page badge counts commits not pushed; the sum of the page badges equals the waiting list's total.
7. The footer shows the sidecar's state and the route on the left, and the three usage bars with percentages on the right; the left pane has no Usage block.
8. Every worker dot has its worker's colour; every note ID is in its type's colour.

## Findings

- **The panel** is `#ws-attention` (`renderer.ts`, around lines 17100 to 17850). Each row already draws the agent state, since-line, git state, dismiss and pending prompts (`ws-attention-since`, `ws-attention-git`, `ws-attention-pending`, `ws-attention-dismiss`).
- **Per-project facts the shell holds:** git state and health marks (`ipc/fleet-health.ts`), CI and test runs per sidecar (FEAT-0161), the workers and their meters on each sidecar's `/api/cockpit/state` (TASK-0700), approvals (`ipc/approvals.ts`).
- **Usage**: the statusline reading for Claude and `desktop/src/ipc/codex-usage.ts` for Codex; today drawn in the left pane's Usage block.
- **The top bar** is `#top-bar` in `desktop/src/renderer/index.html`; the CI and test-run chips are TASK-0700's.

## Impact analysis (2026-10-26)

Checked: [[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run|FEAT-0161]], [[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit|FEAT-0159]] and [[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command|RISK-0013]], [[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt|FEAT-0157]] (needs-elsewhere counts), [[ADR-0044-A-Decision-For-A-Planned-Phase-Waits|ADR-0044]], and the capability register's `shell.workspaces.rail` and `shell.fleet.*` rows.

1. **ADR-0044 decision 5 counts pushes.** Removing the push badge departs from it; see FEAT-0165 open question 1. TASK-0716 removes the overview's push badge only on answer (a).
2. **RISK-0013.** Showing every project's prompts in one place adds no new way to approve; the buttons are FEAT-0159's, with its secret. Consistent.
3. **FEAT-0157's needs-elsewhere count** reads the badge totals; it falls when pushes leave them, which is what it should count.

No requirement conflicts.

## Risk scan (2026-10-26)

No trigger applies: no dependency, variable, path, long-running step or credential. The health line reads facts the shell already polls.

## Verification

### Each criterion and its proof (2026-10-27)

1. **Prompts lead the panel, naming worker, command, wait and project, with Allow and Deny.** `desktop/tests/project-cards.test.mjs`, "prompts come first with their worker, wait and project". The buttons are FEAT-0159's, labelled Approve and Deny since TASK-0670; their answering is FEAT-0159's tests, unchanged.
2. **Each card has four lines, with the values the sidecar and the shell report.** `project-cards.test.mjs`, "a card has its four lines"; `desktop/tests/project-health.test.mjs` for the record each card is drawn from; `tests/test_project_row.py` for the CI and test-run facts.
3. **Red left edge for a failed CI run; blue outline for the open project.** `project-cards.test.mjs`, "a failed CI run is the red edge, the open project the blue outline".
4. **"Restart to update" for a sidecar older than the cockpit.** `project-health.test.mjs`, "a sidecar older than its code says restart to update". The flag is `/api/cockpit/runtime`'s `sidecar_stale` (decision 2, [[TASK-0714]]).
5. **The top bar shows only page icons and search: no CI, no test run.** `desktop/tests/top-bar.test.mjs`, first test. Back, forward, the pin star and the pane toggles stay; the criterion is about the test run and CI.
6. **No page badge counts commits not pushed; the badges sum to the waiting list's total.** `top-bar.test.mjs`, second test, for the renderer; `tests/test_obligations.py` and four others assert `total` equals the sum of the views, and `tests/test_view_landings.py` that commits not pushed are served and never counted ([[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You|ADR-0045]], TASK-0697).
7. **The footer shows sidecar state and route left, three usage bars right; no Usage block.** `desktop/tests/account-budget.test.mjs`, all four tests.
8. **Every worker dot has its worker's colour; every note ID its type's colour.** The card's dots carry `data-colour` from `workerCards`, the right pane's slot (`project-cards.test.mjs`, second test). The panel draws no note IDs; elsewhere the type colours are FEAT-0166's to FEAT-0168's, unchanged here.

### Looked at

Each task was looked at in the live harness, in a separate Electron instance against this repository's sidecar: the projects panel with a second project fed workers, red CI and a held prompt (TASK-0715), the top bar (TASK-0716), and the footer (TASK-0717).

[[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers|TST-0105]] is matched to what was built and is `active`. FEAT-0169 stays `doing` until Edwin walks it and the independent review is done.

## Links

- Design: [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], plate 1
- Phase: [[PHASE-045-The-Cockpit-In-Layers]]
- Acceptance: [[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]
- Code: `desktop/src/renderer/renderer.ts` (`#ws-attention`, top bar), `desktop/src/renderer/index.html`, `desktop/src/ipc/fleet-health.ts`, `desktop/src/ipc/approvals.ts`, `desktop/src/ipc/codex-usage.ts`

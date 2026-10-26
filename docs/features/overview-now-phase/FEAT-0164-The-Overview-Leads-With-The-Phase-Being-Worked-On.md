---
type: "[[feature]]"
id: FEAT-0164
aliases: ["FEAT-0164"]
title: "The overview leads with the phase being worked on and its items, then the other active phases one row each, the planned phases dim, and the completed phases folded"
status: cancelled
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source:
  - "Edwin 2026-10-25, prompt 1: 'Also I think we need to do some work about the overview page it is a little bit too much of a mess. Instead what do we need to show on the overview page: the current actual active phase and features/tasks/issues/requirements in the phase which we are working on or are going to work on. Then the other phases with active items (i.e. active phases) these need to be shown differently and then the planned but not active phases and then the hidden completed phases ...'"
  - "Edwin 2026-10-25, prompt 2: '3. no they should not drop to one line links and definitely not at the bottom, where we won't see them'"
  - "Edwin 2026-10-25, prompt 5: '2. yes'"
goal: "A person opening a project's overview sees, under the Since you looked digest and the six count tiles, the phase being worked on with its features, tasks, issues and requirements by name, then the other active phases one row each, the planned phases as a dim list, and the completed phases folded. The one-line Now band goes, because the strip above the terminal shows the same trail on every page."
requirements: []
tasks:
  - "[[TASK-0694-The-Overview-Shows-The-Now-Phase-Then-The-Other-Phases-By-Status]]"
  - "[[TASK-0695-The-Overviews-One-Line-Now-Band-Goes]]"
  - "[[TASK-0696-The-Overviews-Phase-Section-Is-Proved-And-The-Register-Updated]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
  - "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0031-Ambient-Status-Consolidation]]"
  - "[[FEAT-0036-Live-Work-Views]]"
  - "[[DES-0015-The-Cockpit-In-Layers]]"
  - "[[ISS-0100-Rows-Are-Flex-Chains-Not-Columns]]"
  - "[[ISS-0101-Four-State-Fields-One-Counted-Twice]]"
---

# The overview leads with the phase being worked on

> [!warning] Cancelled 2026-10-26, replaced by DES-0017
> This layout will not be built. Edwin accepted [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]] on 2026-10-26, and it reshapes the same page differently: the active phases move to the left pane, the six count tiles and the focus band leave the overview, and the centre shows what each worker is doing, where the workers are and the commits since the last push. [[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|FEAT-0168]] builds that, in [[PHASE-045-The-Cockpit-In-Layers|PHASE-045]].
>
> Why cancelled and not re-scoped: every acceptance criterion below changes or reverses, starting with criterion 1 (the digest and the six tiles stay at full size), and the title would then describe a page that does not exist. Its three tasks are `superseded` by FEAT-0168's: TASK-0694 by TASK-0709, TASK-0695 by TASK-0710, TASK-0696 by TASK-0713. [[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On|TST-0100]] is retired. The rest of this note is the plan as it stood on 2026-10-25.

The overview's Phases section is replaced: the phase being worked on comes first with its items by name, then the other active phases, the planned phases and the completed ones, each shown differently. Edwin decided the content in prompts 1 and 2 and answered the last question on 2026-10-25, so nothing waits on him. The acceptance check is [[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On|TST-0100]].

**Now phase**, as this note uses it: the phase of the item the session works on now, the Now item that FEAT-0163 TASK-0691 names.

## Goal

Edwin finds the overview "a little bit too much of a mess". Today every live phase gets the same row, sorted by `order:`, so in your-sudoku PHASE-0009 sits above PHASE-0010, the phase being worked on. He wants the phase being worked on first, with its items, and the other phases set apart by status.

## As reported

> "Also I think we need to do some work about the overview page it is a little bit too much of a mess. Instead what do we need to show on the overview page: the current actual active phase and features/tasks/issues/requirements in the phase which we are working on or are going to work on. Then the other phases with active items (i.e. active phases) these need to be shown differently and then the planned but not active phases and then the hidden completed phases ..."
>
> "3. no they should not drop to one line links and definitely not at the bottom, where we won't see them"
>
> "2. yes"
>
> Edwin, 2026-10-25, in project-os-cockpit. The third quote answers whether the digest and tiles shrink to one-line links (no); the last answers whether the one-line Now band goes (yes).

## Scope

**In.** The overview reads, top to bottom:

1. **Since you looked**, the digest, as today, full size.
2. **The six count tiles**, as today, full size.
3. **The Now phase.** Its features, tasks, issues and requirements with titles, grouped Doing, Needs you, Next and Done (folded). When the Now item has no phase, that item and its parent come first, then the focus phase.
4. **The other active phases**, one row each with a bar and counts, opening in place to show their items.
5. **The planned phases**, as a dim compact list.
6. **The completed phases**, folded, as today.
7. **History**, as today.

**Out:**

- The one-line Now band at the top (`buildFocusBand`). It goes (decision 2).
- Grouping the Needs you items by phase and resting a planned phase's decisions. That is [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For|FEAT-0165]]. This feature's Needs you group shows what is owed for the Now phase's items by today's rule.
- Phase-less projects. They keep the live Now board (`buildNowBoard`, TASK-0165); three of the twelve fleet repos have no phase notes.
- The per-phase page (`~overview/<PHASE>`). Unchanged.
- DES-0015's Home and Build views. That design stays `proposed`.

## Decisions

1. **The content and its order** (Edwin, prompts 1 and 2). As listed under Scope. The digest and tiles stay full size near the top.
2. **The one-line Now band goes** (Edwin, 2026-10-25: "2. yes"). The strip shows the same trail on every page (FEAT-0163), so the band would repeat it.
3. **The Now phase follows the session, not only the snapshot** (planner, from prompt 1's "the phase which we are working on or are going to work on"). With no live session it is the focus phase, so the overview stays stable when nobody works.

## Acceptance Criteria

1. The overview's first two sections are the Since you looked digest (when it has something to say) and the six count tiles, at their present size.
2. Below them, the Now phase is shown with its features, tasks, issues and requirements by ID and title, grouped Doing, Needs you, Next and Done; Done is folded.
3. When the session moves to an item in another phase, the overview's Now phase follows within a few seconds. With no live session, the Now phase is the focus phase.
4. When the Now item has no phase, that item and its parent are shown first, then the focus phase.
5. Each other active phase is one row with a bar and counts, and opens in place to show its items.
6. Planned phases are a dim compact list; completed phases are folded, as today.
7. The one-line Now band is gone from the overview.
8. A project with no phase notes still shows the Now board.

## Findings

- **Where the code is.** `renderProjectOverview` (`renderer.ts`, around line 4921) builds the focus band, the tiles, the phase section or the Now board, and the history tile; the digest is prepended by `mountDigestBand`. `buildPhaseSection` (around line 11860) sorts live phases with `sortLivePhases` and folds completed ones.
- **The payload has most of it.** Each phase in the stats payload carries `features` and `loose` items (`StatsPhase`). Whether requirements are among them is for TASK-0694 to check.
- **The Now phase needs a live answer.** The stats payload is the record; the Now item comes from `/api/cockpit/state` (TASK-0691). The overview redraws on the same session events as the strip.
- **FEAT-0031 shrank the overview's Now card to a one-liner** linking onward. Removing it finishes that direction.

## Impact analysis (2026-10-25)

Checked: [[FEAT-0031-Ambient-Status-Consolidation|FEAT-0031]], [[FEAT-0036-Live-Work-Views|FEAT-0036]], REQ-0022 (state above the fold, history below it, cited in `renderProjectOverview`), [[ISS-0100-Rows-Are-Flex-Chains-Not-Columns|ISS-0100]] and [[ISS-0101-Four-State-Fields-One-Counted-Twice|ISS-0101]] (the phase row's columns and fields), [[DES-0015-The-Cockpit-In-Layers|DES-0015]], and the capability register's `shell.pages.overview`.

1. **REQ-0022.** State stays above the fold and history below it. Consistent.
2. **ISS-0100 and ISS-0101.** The other active phases' rows keep the grid columns and the three state fields those issues settled.
3. **DES-0015, consistent direction.** Its Build view groups one active phase, folds the planned phases and folds the closed ones. This feature puts the Now phase first and keeps the other active phases visible, which DES-0015 would fold. DES-0015 is `proposed`, so there is no conflict; if it is accepted, its Build view should start from this layout.
4. **Phase-less projects.** The Now board stays (FEAT-0036, TASK-0165).

No requirement conflicts.

## Risk scan (2026-10-25)

No trigger applies: no dependency, environment variable, path, long-running step or credential. The overview reads routes it already reads, plus `/api/cockpit/state`.

## Verification

Not started.

## Links

- Phase: [[PHASE-016-The-Overview-Answers-Questions]]
- Uses the Now item from: [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]
- Needs you by phase: [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]
- Acceptance: [[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On]]
- Code: `desktop/src/renderer/renderer.ts` (`renderProjectOverview`, `buildPhaseSection`, `buildFocusBand`, `buildNowBoard`), `src/project_os_cockpit/cockpit.py` (stats payload)

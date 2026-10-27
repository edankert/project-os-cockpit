---
type: "[[change]]"
id: CHG-20261027-What-Waits-On-You-Sits-Under-Its-Phase
title: "What waits on you sits under its phase: on the overview's phase list with a No phase line and a grey Planned count, and on the features page at the top of each phase's group"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]", "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "f694939"
pr: ""
impacts: ["desktop/src/renderer/phase-list.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "src/project_os_cockpit/cockpit.py"]
platforms: []
issues: []
features: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-A-Decision-For-A-Planned-Phase-Stops-Counting-And-Commits-Not-Pushed-Leave-The-Badges]]", "[[CHG-20261027-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"]
---

# What waits on you sits under its phase

## Summary

The items that wait on Edwin are now drawn under the phase they belong to. Each item takes one row: a red verb such as Approve or Triage, the note's ID in its type's colour, and its title. A click opens the note.

**On the overview**, the rows sit in the left pane's phase list, as DES-0017's plate 1 draws it:

- each active phase lists its own waiting rows under its bar;
- a "No phase" line follows the active phases, with the counted rows that have no active phase: triage issues, ADRs without a phase, and decisions whose phases are all closed;
- the folded Planned line says how many wait there, for example "2 waiting, not counted". Opened, each planned phase lists its rows in grey;
- the "Active phases" heading shows the total, the same number as the badges: "5 waiting on you" on this repo today.

**On the features page**, each waiting row sits at the top of its phase's group, verb first. On this repo REQ-0032 and REQ-0034 sit at the top of PHASE-029 in grey, because PHASE-029 is planned.

## Impact

- **The overview's left pane** gains the rows, the No phase line, the Planned line's grey note and the heading's total. The rows come from `/api/cockpit/obligations` `items` (TASK-0697), read in the same refresh that draws the badges. The pane is redrawn only when those rows change.
- **The features navigator** (`/api/cockpit/nav?mode=features`):
  - each waiting row is served at the top of its phase's group, marked `waiting: true`; a counted one carries `owed`, a resting one carries `suppressed`;
  - the leading Needs you group keeps only the counted rows with no phase group in the tree, and is left out when none remain;
  - the Quiet group no longer lists a row already drawn under its planned phase, and its label counts what is left;
  - each row also keeps its own place further down the tree, under its feature ([[ADR-0025-An-Owed-Row-May-Appear-Twice|ADR-0025]]).
- **Every other page** keeps its leading Needs you group. That is FEAT-0165 open question 2's default, and Edwin has not answered it.
- **A group's count** in the navigator leaves the waiting rows out, so PHASE-029 still says 2.
- **Capability register**: dated lines on `shell.nav.needs-you` and `shell.overview.phase-list`, and a log line.

## Two readings to know about

- **The features page has no Planned line.** DES-0017 says the rows sit "under PHASE-029, inside the open Planned line". Today's features tree draws each phase as its own group, and the design also says that page "keeps today's navigator". So no Planned line was added to the features tree; the rows sit at the top of PHASE-029's own group.
- **A counted row whose phase is not in the list goes on the No phase line.** The sidecar gives a counted row the group `none` or an active phase. If the list does not show that phase, the row is drawn on the No phase line rather than dropped, so the rows drawn always add up to the heading's total.

## Verification

- **Tests:** desktop 285 passed; pytest 2397 passed, 16 skipped.
  - `desktop/tests/phase-list.test.mjs` gains 4 tests: rows under an active phase, the No phase line after the active phases, the grey Planned rows and their count, and the heading's total.
  - `desktop/tests/needs-you-by-phase.test.mjs` is new, 5 tests running the built `buildNavRow`: the verb first, red or grey; the routed verb as a button; a resting row with no action; a row that is not waiting unchanged; the group count.
  - `tests/test_needs_you_by_phase.py` is new, 7 tests on the sidecar's features tree, including REQ-0032 and REQ-0034 under PHASE-029 on this repo.
- **Mutations:** 26 mutations each failed a test. Among them: counted rows not under their phase, an ADR-0028 rest drawn, a resting row not grey, the Planned count, the heading's total counted from the rows, the No phase line before the active phases, the verb not first, a resting row offering its action, the verb drawn twice, the group count including the waiting rows, the sidecar leaving the row in the leading group, the Quiet group listing it again, and the structural copy replaced.
- **Screenshot:** a mock pane against the built stylesheet matched plates 1 and 2.

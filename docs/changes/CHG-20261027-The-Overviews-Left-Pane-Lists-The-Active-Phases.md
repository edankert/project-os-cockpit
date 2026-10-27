---
type: "[[change]]"
id: CHG-20261027-The-Overviews-Left-Pane-Lists-The-Active-Phases
title: "On the overview, the left pane lists each active phase in two lines with its workers' dots and progress, then folded Planned and Completed lines"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]", "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "fc2a564"
pr: ""
impacts: ["desktop/src/renderer/phase-list.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/worker-cards.ts", "desktop/src/renderer/index.html", "src/project_os_cockpit/now_trail.py"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-A-Decision-For-A-Planned-Phase-Stops-Counting-And-Commits-Not-Pushed-Leave-The-Badges]]"]
---

# The overview's left pane lists the active phases

## Summary

On the overview, the top of the left pane now lists the phases being worked on, as DES-0017's plate 1 draws it. Each active phase takes two lines:

1. its ID in the phase colour, its title, and a dot for each worker on it, in that worker's colour;
2. a green bar and the percentage of its items done.

A phase with one or two items left says "1 item left · close out" in amber under its bar. An active phase with every item resolved says "close out". Below the active phases come two folded lines, PLANNED and COMPLETED, each with the arrow and the number of phases. Opened, each lists its phases; a completed one says how many items it held, "✓ 9".

Every other page keeps its navigator. TASK-0698 will put the waiting decisions under each phase.

## Impact

- **The overview's left pane.** The list replaces the scope pane:
  - the "Scope" heading and the "⌂ Project" row are gone; the overview button and the scoped page's "Overview" link still reach the project overview;
  - "In flight" is gone, and a planned phase now sits in the folded Planned line instead of beside the active ones;
  - the "Completed · N" band is the COMPLETED line.
- **A click on a phase** raises `cockpit:phase-click` with the phase's ID, for TASK-0711's row in the centre. It still opens the phase's overview, as before.
- **The sidecar**: each worker's `on` on `/api/cockpit/state` carries `phase`. That is the phase the worker's note belongs to: the note's `phase:`, else its parent's, or the note itself when it is a phase. It is '' when there is none.
- **Local storage**: `cockpit:scope-planned-open` keeps the Planned line open or closed, beside the existing `cockpit:scope-completed-open`.
- **Capability register**: the new `shell.overview.phase-list` row, and dated lines on `api.read.state` and `shell.state.local`.

## Rules worth knowing

- **A phase is placed by its status alone.** `active` or `doing` is active, a closed status (`done`, `superseded`, `cancelled`) is completed, and anything else is planned. The old pane called a phase complete when all its items were done. Now an active phase with every item done stays above the folded lines and says "close out", because closing a phase is a person's act.
- **A finished agent has no dot.** Its card stays in the right pane until the next prompt (TASK-0707), but it is no longer working on the phase.
- **The dots redraw when a worker moves.** The pane is not redrawn on the worker cards' clock tick.

## Verification

- **Tests:** desktop 276 passed; pytest 2390 passed, 16 skipped.
  - `desktop/tests/phase-list.test.mjs`, 9 tests, runs the built `phase-list.js`, `worker-cards.js` and `renderOverviewScopePane` against a fake DOM. It covers the placing by status, the dots, the hints, the two lines, the folded lines and their counts, the click's event, and the other pages left alone.
  - `tests/test_worker_squares.py` gains "on names the phase the note belongs to", and five of its assertions now include `phase`.
- **Changed tests:** three source tests in `tests/test_completed_work_ordering.py` pinned the old scope pane's builder, its Completed band and its bar. They now pin `buildPhaseListRow`, `buildPhaseListFold` and the bar's own line. The CSS for the six classes nothing draws any more is removed.
- **Mutations:** 21 mutations each failed a test. Among them: a finished worker's dot, the hint at three items, no "close out", completed by counts, the bar on line one, the ID not typed, no event, the folds open by default, the pane drawn on any page, a card without its phase, and the sidecar ignoring the parent's phase.
- **Screenshot:** a mock pane against the built stylesheet matched plate 1's left pane.

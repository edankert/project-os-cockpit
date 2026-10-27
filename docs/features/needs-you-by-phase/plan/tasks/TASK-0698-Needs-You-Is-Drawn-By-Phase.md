---
type: "[[task]]"
id: TASK-0698
aliases: ["TASK-0698"]
title: "What waits on you is drawn under its phase in the left pane, on the overview and on the navigator pages, with a planned phase's waiting items named in grey and not counted"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
effort: "M"
due: ""
depends: ["[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]", "[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"]
blocks: ["[[TASK-0699-Needs-You-By-Phase-Is-Proved-And-The-Register-Updated]]"]
related: []
tests: ["[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---
# What waits on you is drawn under its phase

The rows TASK-0697 serves are drawn under their phase: in the left pane's phase list on the overview, which TASK-0709 builds, and in the navigator on the other pages. This rewrite of 2026-10-26 follows DES-0017, "The left pane, top". It replaces the earlier plan, which drew a Whole project group and an overview Now phase that FEAT-0164 was to build.

## Definition of Done

- [x] On the overview, each active phase in the left pane lists its waiting items under its two lines, one row each: the red verb, the note's ID in its type's colour, and the title. Clicking a row opens the note. *Evidence:* `phaseListModel` places each counted row of the obligations payload's `items` under its `group`; `buildPhaseWaitRow` draws the verb (`.pl-verb`, the blocked red), the ID (`nav-id ov-typed` with the row's type) and the title, and a click opens the note. `desktop/tests/phase-list.test.mjs`, "what waits on you sits under its active phase…".
- [x] A "No phase" line follows the active phases and holds the items with group `none`. *Evidence:* `model.noPhase` holds every counted row whose group is not an active phase in the list: `none`, and a phase the list does not show, such as a closed one, so nothing counted is dropped. `desktop/tests/phase-list.test.mjs`, "a counted item with no active phase sits on the No phase line…".
- [x] The folded Planned line names its waiting items in grey, for example "3 waiting, not counted". Opened, each planned phase lists its waiting rows in the same form, in grey. *Evidence:* `plannedWaitingText` on the Planned line's head (`.pl-fold-note`); each planned phase in the opened line lists its rows with `.is-resting`. Only rows resting for their phase ("waiting for a later phase") are drawn there; a row ADR-0028 rests stays in its page's Quiet group. `desktop/tests/phase-list.test.mjs`, "a planned phase lists its resting items in grey…"; screenshot against the built stylesheet.
- [x] The waiting list's heading shows the total waiting, equal to the sum of the page badges. *Evidence:* the "Active phases" heading carries the payload's `total` in a badge, "5 waiting on you" on this repo today. `total` is the sum of the page badges, read in the same refresh that draws them (`refreshObligationBadges`). `desktop/tests/phase-list.test.mjs`, "the heading shows the badges' total…".
- [x] On a navigator page whose tree groups by phase (the features page's features-by-phase tree), that page's waiting rows sit under their phase. On the feature page of FEAT-0164, REQ-0032 and REQ-0034 sit under PHASE-029 inside the open Planned line. *Evidence:* the sidecar's `_waiting_under_phases` puts the features page's waiting rows at the top of their phase's group, marked `waiting`; `buildNavRow` draws them verb first. On this repo REQ-0032 and REQ-0034 sit at the top of PHASE-029's group, in grey. `tests/test_needs_you_by_phase.py`, including "this repository draws the planned requirements under PHASE-029". **Assumption:** today's features tree has no Planned line, because each phase is its own group. DES-0017 says the page "keeps today's navigator", so no Planned line was added to the features tree; the rows sit in PHASE-029's own group.
- [x] A page whose navigator has no phase tree keeps today's leading Needs you group, unless Edwin answers FEAT-0165 open question 2 differently. *Evidence:* `_VIEWS_WITH_A_PHASE_TREE` is the features view alone. `tests/test_needs_you_by_phase.py`, "a page with no phase tree keeps its leading group". Open question 2 is unanswered, so the default holds.
- [x] Each page badge counts only that page's counted waiting items. A resting item adds nothing. *Evidence:* the badges are TASK-0697's; a row resting for its phase is drawn with `suppressed` and no `owed`, so it offers no action and counts nowhere. `tests/test_needs_you_by_phase.py`, "the features badge counts only the counted rows"; `desktop/tests/needs-you-by-phase.test.mjs`, "a row resting for a planned phase is grey and routes nowhere".
- [x] No ID in these rows is drawn in link blue. *Evidence:* every ID is `nav-id ov-typed` with its type; both renderer test files assert no link class in these rows.
- [x] Renderer tests: rows under an active phase; the No phase line after the active phases; the grey Planned line with its count, and its rows when opened; the heading total equal to the badges; rows under a phase in the features tree; a resting item not counted. *Evidence:* `desktop/tests/phase-list.test.mjs` gains 4 tests, `desktop/tests/needs-you-by-phase.test.mjs` has 5 and `tests/test_needs_you_by_phase.py` has 7. Desktop 285 passed; pytest 2397 passed, 16 skipped. 26 mutations each failed a test, among them counted rows not under their phase, an ADR-0028 rest drawn, the resting row not grey, the Planned count, the heading total counted from the rows, the No phase line before the active phases, the verb not first, a resting row offering its action, the verb drawn twice, the group count including the waiting rows, the sidecar leaving the row in the leading group, the Quiet group listing it again, and the structural copy replaced.
- [x] The capability register's `shell.nav.needs-you` row is updated in this task's commit, with a change note. *Evidence:* dated lines on `shell.nav.needs-you` and `shell.overview.phase-list`, and a log line; [[CHG-20261027-What-Waits-On-You-Sits-Under-Its-Phase]].

## Steps

- [x] Read the navigator's owed-group drawing and TASK-0709's phase list.
- [x] Draw the rows from the `group` and `verb` fields TASK-0697 serves; draw nothing from the record that the payload does not say.

## Notes

- Permission prompts are not waiting rows. FEAT-0169's TASK-0715 puts them first in the projects panel.

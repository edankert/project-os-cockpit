---
type: "[[task]]"
id: TASK-0698
aliases: ["TASK-0698"]
title: "What waits on you is drawn under its phase in the left pane, on the overview and on the navigator pages, with a planned phase's waiting items named in grey and not counted"
status: backlog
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

- [ ] On the overview, each active phase in the left pane lists its waiting items under its two lines, one row each: the red verb, the note's ID in its type's colour, and the title. Clicking a row opens the note.
- [ ] A "No phase" line follows the active phases and holds the items with group `none`.
- [ ] The folded Planned line names its waiting items in grey, for example "3 waiting, not counted". Opened, each planned phase lists its waiting rows in the same form, in grey.
- [ ] The waiting list's heading shows the total waiting, equal to the sum of the page badges.
- [ ] On a navigator page whose tree groups by phase (the features page's features-by-phase tree), that page's waiting rows sit under their phase. On the feature page of FEAT-0164, REQ-0032 and REQ-0034 sit under PHASE-029 inside the open Planned line.
- [ ] A page whose navigator has no phase tree keeps today's leading Needs you group, unless Edwin answers FEAT-0165 open question 2 differently.
- [ ] Each page badge counts only that page's counted waiting items. A resting item adds nothing.
- [ ] No ID in these rows is drawn in link blue.
- [ ] Renderer tests: rows under an active phase; the No phase line after the active phases; the grey Planned line with its count, and its rows when opened; the heading total equal to the badges; rows under a phase in the features tree; a resting item not counted.
- [ ] The capability register's `shell.nav.needs-you` row is updated in this task's commit, with a change note.

## Steps

- [ ] Read the navigator's owed-group drawing and TASK-0709's phase list.
- [ ] Draw the rows from the `group` and `verb` fields TASK-0697 serves; draw nothing from the record that the payload does not say.

## Notes

- Permission prompts are not waiting rows. FEAT-0169's TASK-0715 puts them first in the projects panel.

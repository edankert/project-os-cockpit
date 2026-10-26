---
type: "[[task]]"
id: TASK-0709
aliases: ["TASK-0709"]
title: "On the overview, the top of the left pane lists each active phase in two lines with its workers' dots and its progress, then folded Planned and Completed lines"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "M"
due: ""
depends: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]"]
blocks: ["[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]", "[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]"]
related: []
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# On the overview, the top of the left pane lists each active phase in two lines with its workers' dots and its progress, then folded Planned and Completed lines

The phases move to the left pane on the overview. FEAT-0165's TASK-0698 then draws the waiting items under them. Needs no answer from Edwin.

## Definition of Done

- [ ] On the overview, the top of the left pane shows each active phase in two lines: the ID in its type's colour, the title and a dot for each worker on the phase; then a progress bar and the percentage done.
- [ ] A worker is on a phase when the note it works on now belongs to it (FEAT-0168, decision 2). The dots use the workers' colours from TASK-0703.
- [ ] A phase with one or two items left adds "N item(s) left · close out"; an active phase with every item resolved says "close out".
- [ ] A folded Planned line and a folded Completed line, each with today's open/close arrow, an uppercase name and a count. Opened, Planned lists every planned phase.
- [ ] Clicking a phase raises an event the centre can use (TASK-0711 adds its row).
- [ ] On every other page the top of the left pane is today's navigator.
- [ ] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue.
- [ ] Renderer tests: two lines per active phase; worker dots; the hint; the folded lines and their counts; the navigator unchanged on other pages.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the overview's phase list in the left pane, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read how the left pane's top swaps by page, and the stats payload's phases.

## Notes

- This takes over from FEAT-0164's TASK-0694, which is superseded.

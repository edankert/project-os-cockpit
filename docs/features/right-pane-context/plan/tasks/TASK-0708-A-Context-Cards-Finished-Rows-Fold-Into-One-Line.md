---
type: "[[task]]"
id: TASK-0708
aliases: ["TASK-0708"]
title: "In a context card that mixes open and finished rows, the finished rows fold into one line with a solid square each, as the overview draws them, never a filter, and FEAT-0166's criteria are proved"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"
effort: "S"
due: ""
depends: ["[[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is]]", "[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]"]
blocks: []
related: []
tests: ["[[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
---

# In a context card that mixes open and finished rows, the finished rows fold into one line with a solid square each, as the overview draws them, never a filter, and FEAT-0166's criteria are proved

The one addition DES-0017 makes to today's context cards, and the close-out work for FEAT-0166.

## Definition of Done

- [ ] In a card that mixes open and finished items, the finished rows fold into one line at the card's bottom, "▸ N done", followed by one small solid square per row in its note's type colour, drawn with the overview's square as TASK-0705 reuses it (DES-0004; FEAT-0167, decision 6).
- [ ] Clicking the line opens the rows in place; hovering a square names its row.
- [ ] A card whose items are all finished stays closed, as today; a card with none finished is unchanged.
- [ ] Nothing is hidden: no setting, toggle or page state removes a row. The code comment beside the fold says why this is not TASK-0269's filter.
- [ ] Renderer tests: a mixed card folding; opening it; the hover name; an all-finished card closed; no row lost.
- [ ] Each of FEAT-0166's 6 criteria is ticked with its proof.
- [ ] TST-0102 is matched to what was built and moved from `draft` to `active`.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.context.pane` row extended with the fold, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read TASK-0274's comment in `renderContextGroup` first.

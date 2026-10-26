---
type: "[[task]]"
id: TASK-0702
aliases: ["TASK-0702"]
title: "The right pane shows one note's context on every page, the overview showing main's note in place of the record column, and its first line names the note and whose it is"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"
effort: "M"
due: ""
depends: ["[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]"]
blocks: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]", "[[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]"]
related: []
tests: ["[[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
---

# The right pane shows one note's context on every page, the overview showing main's note in place of the record column, and its first line names the note and whose it is

The right pane gets the same top half on every page: one note's context. On the overview that is main's note instead of the record column. Needs no answer from Edwin; the data exists. First task of DES-0017's build, because the band's trail can only go once this line exists.

## Definition of Done

- [ ] On a page with a note open, the pane's first line is the worker's dot (main's colour when the open note is main's Now item, else none), the ID, the title and "the open note"; today's context cards follow unchanged.
- [ ] On the overview, the pane shows the context of main's note, the Now item from `/api/cockpit/state` ([[TASK-0691]]), with "main's note" on its first line. With no live session it is the focus item.
- [ ] The pane accepts a selected worker's note, so TASK-0703 can switch it by a click; until then the selection is always main.
- [ ] The overview's record column is removed from the right pane. The change note says where each of its four facts is reached instead.
- [ ] The context scrolls on its own and its bottom edge fades out.
- [ ] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue.
- [ ] Renderer tests: the first line on a note page; the overview drawing main's note; the fallback to the focus item; no record column; no square or mark in front of any row.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets an updated `shell.context.pane` row, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read `renderRightPane` and `renderContextGroup`, including the TASK-0269 and TASK-0274 comments.
- [ ] Find where the overview draws the record column and remove it.
- [ ] Draw the first line from the context payload and the Now item.

## Notes

- The fold of finished rows is TASK-0708, not this task.
- The band above the terminal still shows its trail until TASK-0703; both can show for a while, which is the reason TASK-0703 comes next.

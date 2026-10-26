---
type: "[[task]]"
id: TASK-0702
aliases: ["TASK-0702"]
title: "The right pane shows one note's context on every page, the overview showing main's note in place of the record column, and its first line names the note and whose it is"
status: done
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

- [x] On a page with a note open, the pane's first line is the worker's dot (main's colour when the open note is main's Now item, else none), the ID, the title and "the open note"; today's context cards follow unchanged. (evidence: desktop/tests/context-pane.test.mjs "a page with a note open shows that note…"; seen on the FEAT-0166 page at 1600 px)
- [x] On the overview, the pane shows the context of main's note, the Now item from `/api/cockpit/state` ([[TASK-0691]]), with "main's note" on its first line. With no live session it is the focus item. (evidence: desktop/tests/context-pane.test.mjs "the overview shows main's note…" and "with no live session main's note is the focus item…"; seen on the overview and the release page)
- [x] The pane accepts a selected worker's note, so TASK-0703 can switch it by a click; until then the selection is always main. (evidence: `contextSelection` read by `loadContextPane`; desktop/tests/context-pane.test.mjs "the pane accepts a selected worker's note…". The setter itself is TASK-0703's: the repo's unreachable-function guard refuses one with no caller)
- [x] The overview's record column is removed from the right pane. The change note says where each of its four facts is reached instead. (evidence: desktop/tests/context-pane.test.mjs "the record column is gone…"; the table in [[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]])
- [x] The context scrolls on its own and its bottom edge fades out. (evidence: desktop/tests/context-pane.test.mjs "the context scrolls on its own…"; the fade seen over the Changed card)
- [x] Every note ID drawn is in its type's colour from `cockpit.css`; none is link blue. (evidence: desktop/tests/context-pane.test.mjs "the first line's ID is in its type's colour…"; context rows already used `ov-typed`. A design note has no type colour token and stays grey)
- [x] Renderer tests: the first line on a note page; the overview drawing main's note; the fallback to the focus item; no record column; no square or mark in front of any row. (evidence: desktop/tests/context-pane.test.mjs, 10 passed; desktop suite 260 passed)
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets an updated `shell.context.pane` row, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). (evidence: `shell.context.pane` row and the 2026-10-26 log line)

## Steps

- [x] Read `renderRightPane` and `renderContextGroup`, including the TASK-0269 and TASK-0274 comments.
- [x] Find where the overview draws the record column and remove it.
- [x] Draw the first line from the context payload and the Now item.

## Notes

- The fold of finished rows is TASK-0708, not this task.
- The band above the terminal still shows its trail until TASK-0703; both can show for a while, which is the reason TASK-0703 comes next.

## Next Actions

- 2026-10-26: done; see [[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]. Next in DES-0017's build order is TASK-0703, which sets `contextSelection` from a worker card's click and calls `loadContextPane(currentRel)`.
- Put to Edwin: acceptance debt and the link to open review requests have no place in the shell now that the record column is gone.

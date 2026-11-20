---
type: "[[plan]]"
title: "Delivery plan: every question on a card has a note box"
status: active
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: every question on a card has a note box

Seven tasks, in the order Edwin asked for: the note box first, then the two fixes, then the layouts. The note box comes first because it is the one thing Edwin cannot do today; everything after it improves what he can already do.

## Delivery sequence

1. [[TASK-0817-Every-Question-On-A-Card-Has-A-Note-Box-And-Picking-An-Option-Stays-On-It|TASK-0817]] (doing): a note box under every question in today's bar, and picking an option no longer jumps to the next question. Renderer only; the sidecar already takes `parts[k].text`.
2. [[TASK-0818-A-Whole-Card-Note-Reaches-The-Agent-And-A-Long-Option-Ends-With-An-Ellipsis|TASK-0818]]: the two sidecar defects in `cards.py`. Independent of task 1 by file, so it can run beside it.
3. [[TASK-0819-A-Questions-Name-And-Each-Options-Label-And-Description-Reach-The-Bar-Apart|TASK-0819]]: the plugin sends `header` and options as `{label, description}`; the sidecar fills `choices` beside `options`. After task 2, because both change `_options`.
4. [[TASK-0820-A-Question-Card-Shows-A-Question-List-The-Current-Question-And-What-The-Agent-Receives|TASK-0820]]: the question card's new layout. After tasks 1 and 3: it redraws the note box from task 1 and reads `header` and `choices` from task 3.
5. [[TASK-0821-The-Quiet-Bar-Says-What-The-Session-Is-On-And-What-Waits-Elsewhere|TASK-0821]]: the quiet bar's new layout. Independent of tasks 1 to 4 except that it edits the same file, `answer-bar.ts`, in a different function; do it after task 4 to avoid a merge.
6. [[TASK-0822-The-Register-Rows-And-The-Tests-For-The-Redesigned-Bar|TASK-0822]]: the register rows, the remaining tests, and the walk of [[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question|TST-0115]] after a restart.
7. [[TASK-0823-Cockpit-Withdraw-Says-Why-It-Was-Refused|TASK-0823]]: `cockpit withdraw` prints why it was refused. Independent of every other task; it can be done at any point.

Each task that changes behaviour adds its own tests in the same commit. Task 6 adds the tests that cover the whole card, and the register rows that the change notes name.

## Dependencies

- **Built on:** FEAT-0172 (the bar), FEAT-0173 (the question dialog becomes a card), FEAT-0163 (the Now trail the quiet bar reads), FEAT-0177 (Sit through). All are built.
- **The plugin change reaches only new sessions.** Tasks 1 and 2 help every card at once. Task 3 helps only cards filed by sessions started after the plugin is rebuilt and installed, so the sidecar keeps reading the old string options.
- **A cockpit restart** is needed before Edwin sees any of it; say so in each change note.

## Open questions

- None that block task 1. The assumptions are recorded in each task's Notes.

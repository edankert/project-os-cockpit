---
type: "[[task]]"
id: TASK-0758
aliases: ["TASK-0758"]
title: "The bar is one quiet line when nothing waits, and a card that grows and still fits in a 700 px window"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D6 B; FEAT-0172 open question 2"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "S"
due: ""
depends: ["[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]"]
blocks: ["[[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node]]", "[[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked]]"]
related: []
tests: []
---

# The bar is one quiet line when nothing waits, and a card that grows and still fits in a 700 px window

The bar has its own styles, so the quiet line stays thin and a card grows only as far as it needs. Round 3 was checked at 1440, 860 and 700 px; the real bar must hold at 700 px too.

## Definition of Done
- [x] `renderer.css` has rules for `.answer-bar` and its parts (about 60 lines, uncommitted), and a card is capped at 46 % of the window's height.
- [ ] With nothing waiting, the bar is one line, no taller than the empty space above the terminal today. Both heights are measured in px and written here.
- [ ] In a window 700 px high, a card with three options and the five answers shows in full, and the terminal keeps enough rows to read a prompt. The row count is written here.
- [ ] The bar reads in the light and the dark theme.
- [ ] FEAT-0172 open question 2 (how the bar fits at 700 px) is answered in the feature note from these numbers.

## Files it touches
- `desktop/src/renderer/renderer.css` only.

## Notes
- The measurement can use the harness the acceptance walks use (memory: "Acceptance walk venue"), so Edwin's running app need not restart.

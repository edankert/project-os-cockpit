---
type: "[[task]]"
id: TASK-0758
aliases: ["TASK-0758"]
title: "The bar is one quiet line when nothing waits, and a card that grows and still fits in a 700 px window"
status: done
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
- [x] With nothing waiting, the bar is one line, no taller than the empty space above the terminal today. Both heights are measured in px and written here. **Done:** one line, 35 px. The space it takes was 0 px before (nothing sat there), so the box could not hold literally; Edwin, 2026-10-29, on the 35 px taken from the note: "that is fine".
- [x] In a window 700 px high, a card with three options and the five answers shows in full, and the terminal keeps enough rows to read a prompt. The row count is written here. **Done:** at 1280×700 with the terminal shown, a card with three options and a body is 194 px and shows in full (scrollHeight = clientHeight); with Reply open it is 246 px, still in full. The terminal keeps 17 rows at 87 columns. At 900×700, the app's minimum width, the same card hits the 46vh cap (322 px) and scrolls: the five answers stay in view because their row is sticky, and options 2 and 3 need a scroll.
- [x] The bar reads in the light and the dark theme. **Done:** screenshots of the card in both themes at 1280×700, read by eye; the passage highlight reads in both.
- [x] FEAT-0172 open question 2 (how the bar fits at 700 px) is answered in the feature note from these numbers. **Done:** answered in the feature note.

## Files it touches
- `desktop/src/renderer/renderer.css` only.

## Notes
- The measurement can use the harness the acceptance walks use (memory: "Acceptance walk venue"), so Edwin's running app need not restart.

## Measurements (2026-10-29)

- **The quiet bar is 35 px, one line,** at 1280×800 and at 1280×700, with or without the terminal.
- **Before the bar, nothing sat between the note and the terminal** (checked at `1e379d9~1`: `#stage-main` and `#terminal-pane` were adjacent). So the bar's 35 px come from the note area. The first box asks for "no taller than the empty space above the terminal today", which was 0 px, so it is left open: whether 35 px is acceptable is Edwin's call on the walk (TASK-0762).
- Shots are in the session scratch folder `bar-walk/shots/`, prefixes `h700-` and `700-`. They were taken in a separate Electron instance against a copy of the notes.

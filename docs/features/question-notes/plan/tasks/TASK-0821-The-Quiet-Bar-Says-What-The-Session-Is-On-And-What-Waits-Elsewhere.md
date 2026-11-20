---
type: "[[task]]"
id: TASK-0821
aliases: ["TASK-0821"]
title: "When nothing waits, the bar says what the session is working on, counts what waits in words, and names the project where a prompt waits"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Edwin 2026-11-20, card b25f0d984cd1: 'then the new layout and the quiet bar'"
  - "The accepted redesign: https://claude.ai/artifact/XJaH2tERgYd2VJGahAkPgd, 'The quiet bar, when nothing waits'"
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0798-The-Quiet-Bar-Counts-What-Still-Waits]]", "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]", "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
tests: ["[[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question]]"]
---

# The quiet bar says what the session is on and what waits elsewhere

When nothing waits in the open project, the bar today is one grey sentence ("Nothing waits on you in Man on spacehopper.") and a row of buttons. The redesign keeps the same facts and adds what the session is doing, so the bar is worth a glance even when it asks for nothing.

## Definition of Done

- [x] A state dot at the left, with "Nothing waits on you" beside it.
- [x] What the session is working on, from the Now trail the strip already reads (FEAT-0163): "The session is on TASK-0037 Bring the right horn…", or "Focus: …" when the trail only knows the focus item. With no trail, the line is left out. *(Not built: "· 6 min". The Now trail has no start time for the item.)*
- [x] The counts in words: "2 to verify", "1 to decide". A count of zero is left out.
- [x] A permission prompt waiting in another project names that project, for example "1 prompt in Your Trainer". A click opens that project.
- [x] Sit through and Ask the agent stay, with their current behaviour and keys.
- [x] It fits at 700 px wide; the longest item, the Now line, is shortened with "…" first.
- [x] Node tests: each item drawn from a fixed state, a zero count left out, no Now line without a trail, the other project's name, and the click target.

## Steps

- [x] Redraw the quiet line in `answer-bar.ts`, reading the counts TASK-0798 already computes.
- [x] Read the Now trail from the state the strip uses.
- [x] Name the other project for each waiting prompt.
- [x] Styles at 1440 px and 700 px; node tests.

## Notes

- **Prompts in more than one other project.** The redesign draws one. Assumption: one item per project ("1 prompt in Your Trainer", "2 prompts in Deck"), each opening its project.
- **The state dot's colours** follow the strip's worker dots, so the same colour means the same thing in both places.
- Files: `desktop/src/renderer/answer-bar.ts`, the bar's CSS, the bar's node tests; possibly `renderer.ts` where it hands state to the bar.

## Outcome (2026-11-20)

**The code is complete and every item above is met; the task stays `doing` until Edwin walks [[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question|TST-0115]].** Since 2026-11-20 the validator refuses a task at `done` whose acceptance check is not settled (`VERIFY-ACCEPTANCE`).

`barQuietHtml` in `answer-bar.ts` takes the projects with prompts (`BarElsewhere[]`) and the Now trail; `renderer.ts` passes them and repaints the quiet line when a new state reading arrives. The line is two groups: what is going on, cut short first, and the buttons, which wrap to a second row on a narrow window. The project's own name moved into the hover text, as the design drew it. Checked at 1,100 and 760 pixels wide in headless Chrome.

## Fix after Edwin's first look (2026-11-20)

Edwin, after the restart: "The size of the empty bar is totally wrong, it takes up way too much space". The quiet line's `flex: 1 1 auto` sat on the `.bar-quiet` class, and the bar element above the terminal carries that class too. So the bar grew into the note view's height instead of keeping to its line. The pre-walk had seen it as "the quiet bar also fills 420 px tall" and put it down to the harness; that was wrong. Now only the line inside grows, and `.answer-bar.bar-quiet` is `flex: 0 0 auto`. The left half no longer takes 440 pixels, so the buttons stay on the same line when they fit, and "N lapsed into the agent's assumption" became "N lapsed" with the full sentence on hover. Measured in headless Chrome with the cockpit's column layout and a busy line (four counts, lapsed cards, a prompt in another project): 36 pixels tall at 1,300 wide, 61 pixels (two lines) at 800 to 1,000. A desktop test fails if the bar element is given a grow rule again.

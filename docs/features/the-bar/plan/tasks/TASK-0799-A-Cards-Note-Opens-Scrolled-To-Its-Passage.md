---
type: "[[task]]"
id: TASK-0799
aliases: ["TASK-0799"]
title: "A card's note opens scrolled to its passage, not at the top"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]], agent pre-walk 2026-10-29, step 2"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "S"
due: ""
depends: ["[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]"]
blocks: []
related: ["[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]", "[[CHG-20261029-Z-The-Quiet-Bar-Counts-What-Still-Waits-And-A-Cards-Note-Opens-At-Its-Passage]]"]
tests: []
---

# A card's note opens scrolled to its passage

An agent walked TST-0114 step 2 in the live harness on 2026-10-29. A card about FEAT-0172 quoted the first sentence of its Goal. The note opened above the bar and the sentence was highlighted, but the page stayed at its top: the highlight sat about 1,250 px below the visible part of the note. Pressing o from another note did the same. FEAT-0172 criterion 2 says the note opens scrolled to the quote.

**Cause.** `navigateTo` renders the note and calls `barMarkPassage`, which marks the quote and scrolls it into view. A few lines later `navigateTo` calls `applyScrollTarget`, which in the next animation frame set `docView.scrollTop = 0` for any navigation with no fragment that is not a step back through history. That undid the scroll to the passage.

## Definition of Done
- [x] When the note just rendered holds the bar's passage mark, `applyScrollTarget` scrolls to the mark instead of the top. A fragment, a held position and a step back through history still win.
- [x] A desktop test runs the built `applyScrollTarget` with a marked passage and fails without the change.

## Files it touches
- `desktop/src/renderer/renderer.ts`: `applyScrollTarget`.
- `desktop/tests/answer-bar-wiring.test.mjs`.

## Result

Built 2026-10-29.

- **Test.** "a note opened for a card is scrolled to its passage, not to the top" in `answer-bar-wiring.test.mjs` runs the built `applyScrollTarget`. It checks the passage is scrolled into view and the top is not set, that a note with no passage still opens at the top, and that history and a held position still win.
- **Mutation.** Putting back `docView.scrollTop = 0` in the built `renderer.js` fails that test and no other.
- **In the harness.** After the fix, pressing o on the card opened FEAT-0172 with the quoted sentence 197 px below the top of the note pane, in view (screenshot `walkA-shots/fix-0799-scrolled-to-quote.png` in the agent's scratchpad).

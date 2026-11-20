---
type: "[[task]]"
id: TASK-0818
aliases: ["TASK-0818"]
title: "A whole-card note on a several-question card reaches the agent, and a long option is no longer cut without a sign"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Edwin 2026-11-20, card b25f0d984cd1: 'first the note box with the two fixes'"
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0819-A-Questions-Name-And-Each-Options-Label-And-Description-Reach-The-Bar-Apart]]"]
related: []
tests: []
---

# A whole-card note reaches the agent, and a long option ends with "…"

Two defects in `src/project_os_cockpit/cards.py`, both found while drawing the redesign.

1. **A Reply's text on a several-question card never reaches the agent.** The sidecar stores the card-level `text`, but `answer_words` builds the several-question answer from the parts only and drops it. Checked: the text is in the store and missing from the prompt.
2. **An option longer than 200 characters is cut with no sign.** `_options` cuts each option at 200 characters and adds nothing at the cut, so Edwin reads half a sentence as if it were whole. 50 of 417 options across the fleet are cut.

## Definition of Done

- [x] On a several-question card, an answer with a card-level `text` reaches the agent: it follows the numbered per-question lines, and the Decision record line includes it too.
- [x] An option of up to 600 characters is kept whole.
- [x] An option longer than that is cut at a word boundary and ends with "…".
- [x] Python tests: a several-question Reply with card text delivers that text; a 300-character option is kept whole; a 700-character option ends with "…" and is no longer than the limit.

## Steps

- [x] In `answer_words`, append `ans["text"]` after the parts' lines when present.
- [x] In `_options`, raise the limit to 600 and mark a cut with "…".
- [x] Tests in the cards test module; run the Python suite.

## Notes

- **The limit, 600, is an assumption.** The redesign says "raise the limit" and names no number. 600 keeps every option measured in the fleet whole and still bounds the store. TASK-0819 splits an option into label and description; the limit then applies to the two together.
- **Why fix the card-level text when TASK-0820 drops Reply from question cards.** Until TASK-0820 lands, Reply is still on those cards. And the API accepts card-level text from any caller, so it must not be dropped silently.
- Files: `src/project_os_cockpit/cards.py` and its tests.

## Outcome (2026-11-20)

`answer_words` adds "On the whole card: …" after the numbered lines (`cards.py`). `_option_text` keeps 600 characters and cuts a longer option at a word, unless that would lose more than a fifth of it (one very long word), and ends it with "…". Tests: `test_a_note_on_each_question_and_on_the_whole_card_reach_the_agent` and `test_a_long_option_is_kept_whole_and_one_past_the_limit_says_it_was_cut` in `tests/test_cards.py`.

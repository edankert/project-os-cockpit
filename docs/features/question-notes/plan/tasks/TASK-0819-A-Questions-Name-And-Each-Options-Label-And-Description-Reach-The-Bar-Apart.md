---
type: "[[task]]"
id: TASK-0819
aliases: ["TASK-0819"]
title: "A question's short name, and each option's label and description, reach the bar apart instead of joined into one string"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Edwin 2026-11-20, card b25f0d984cd1: 'Build it all'"
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "M"
due: ""
depends: ["[[TASK-0818-A-Whole-Card-Note-Reaches-The-Agent-And-A-Long-Option-Ends-With-An-Ellipsis]]"]
blocks: ["[[TASK-0820-A-Question-Card-Shows-A-Question-List-The-Current-Question-And-What-The-Agent-Receives]]"]
related: ["[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]"]
tests: []
---

# A question's name and each option's label and description reach the bar apart

Claude Code's question dialog gives each question a short `header` ("Horns", "Seam") and each option a `label` and a `description`. The plugin (`dialogCard` in `desktop/plugin/claude-code/hooks/register.ts`) drops the header and joins label and description into one "label: description" string. The new layout (TASK-0820) needs them apart.

## The contract

The card keeps `options` as a list of strings, unchanged, so every existing reader keeps working: today's bar, the review desk, the overview and Deck. Each card, and each part of a several-question card, gains two fields:

- `header`: the question's short name. Absent when the asker sent none.
- `choices`: one entry per option, in the same order as `options`. Each is `{label, description, recommended, asks_note}`.

The sidecar fills `choices` when the card is filed, so every reader sees the same values:

- An option may arrive as a string, the old way, or as `{label, description}`. A string becomes `{label: <the string>, description: ""}`. The matching `options` entry stays "label: description", as today.
- `recommended` is true when the label ends with "(Recommended)", Claude Code's convention. Those words are removed from the label.
- `asks_note` is true when the label or description asks for a note. The first rule is the redesign's: the words "note field", "say in the note" or "describe", ignoring case. *As built, the rule is narrower: "note field" or "note box" only (see the Outcome).*

## Definition of Done

- [x] The plugin sends each question's `header`. *(Changed: options stay "label: description" strings; see Outcome.)*
- [x] The sidecar stores `header` on each part (`_parts`, up to 40 characters) and serves it in the cards API. *(Changed: no `choices` field; see Outcome.)*
- [x] A card filed with string options, by `cockpit ask --option` or an older plugin, has no `header` and still answers as before.
- [x] `options` keeps its current shape, so the review desk, the overview and today's bar are unchanged.
- [x] `answer_words` names a chosen option by its label and description, as today.
- [x] Plugin test: `header` is kept (`ask-dialog.test.ts`). The splitting, the pill and the note marker are tested in the bar (`answer-bar.test.mjs`).

## Steps

- [x] `register.ts`: keep `header`; send options as objects.
- [x] `cards.py`: accept both shapes in `_options`; build `choices`; store `header`.
- [x] Tests on both sides; run the plugin and Python suites.

## Notes

- **Parallel fields rather than options as objects.** Turning `options` into objects would break every reader at once, including Deck, which reads the sidecar's cards. Adding `choices` beside it breaks none.
- **The `asks_note` rule is a first guess.** It is the regular expression the redesign's mock used. If it marks the wrong options in real cards, widen or narrow it; it lives in one place, in the sidecar.
- **`cockpit ask` keeps `--option` as text.** Giving it a separate description flag is not part of this task.
- **Older sessions.** A Claude session started before the plugin is rebuilt and reinstalled keeps sending joined strings. Its cards show no header, but each option still shows its label and description apart, because the bar splits "label: description" itself (see the Outcome).
- Files: `desktop/plugin/claude-code/hooks/register.ts` and its tests, `src/project_os_cockpit/cards.py` and its tests.

## Outcome (2026-11-20)

**Built more simply than this note's contract.** The plugin keeps `header`, and nothing else in the card's shape changes. The bar splits each "label: description" string itself (`barSplitOption`: at the first ": " when the label is 60 characters or fewer), turns "(Recommended)" or "(proposed)" into a pill, and spots an option asking for a note by its words (`BAR_ASKS_FOR_NOTE`, "note field" or "note box").

Why: the split works for every card, including those from Claude sessions started before the plugin was rebuilt and from `cockpit ask --option`, which send strings. A `choices` field would have needed the same split in the sidecar for those cards anyway, plus a second copy of each option in every stored card. The cost is that another reader drawing label and description apart, such as Deck, repeats the split; the register's `shell.agents.cards` line says how.

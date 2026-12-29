---
type: "[[task]]"
id: TASK-0858
aliases: ["TASK-0858"]
title: "A question in Claude Code's dialog that allows several options becomes a question with ticks"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]", "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"]
parent: "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
effort: "S"
due: ""
depends: ["[[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One]]", "[[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options]]"]
blocks: []
related: []
tests: ["[[TST-0133-The-Question-Dialogs-Multi-Select-Reaches-The-Card]]"]
---

# The question dialog's multi-select becomes a question with ticks

When Claude Code's own question dialog allows several options, the card in the bar shows ticks. Today the plugin turns `multiSelect` into the words "(any number may be chosen)".

The old-with-new cases are in [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]], "Edge cases".

## Definition of Done

- [x] `dialogCard` in `desktop/plugin/claude-code/hooks/register.ts` sends `several: true` for a question with `multiSelect: true`, on a one-question card and on a part. Any other value sends no field.
- [x] It still adds the words to the title. An older sidecar ignores the new field, and then the words are all Edwin sees. A comment in the code says so.
- [x] A question filed by the plugin and a current sidecar has `several` and no such words on the stored card. One test feeds the plugin's exact output to the Python store, through a shared fixture or a copied literal with a comment naming its source.
- [x] The answer to that card, as the session receives it, names the dialog's own labels separated by commas, without their descriptions.
- [x] The refusal the agent reads does not say that only one option can be chosen.
- [x] [[TST-0133-The-Question-Dialogs-Multi-Select-Reaches-The-Card|TST-0133]]'s `command:` passes.

## Steps

- [x] Change `DialogCard` and `dialogCard`.
- [x] Update the case "several questions go as one card with a part each" in `desktop/plugin/claude-code/tests/ask-dialog.test.ts`, and add one for a one-question card.
- [x] Add the Python half to `tests/test_cards.py`.

## Acceptance checks reopened

None. [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]] is new and covers this.

## Notes

- The plugin refuses the dialog, and the answer arrives as the session's next prompt. So there is no dialog result to fill in. Claude Code joins several chosen labels with commas in its own answer, and `answer_words` writes them the same way.
- A session that is already running keeps the old plugin until it is restarted.
- Run the plugin's tests with `command claude plugin test plugin/claude-code` from `desktop/`, because `claude` is an alias on this machine.

## Outcome

Built on 2026-12-29 in `register.ts`. A dialog question with `multiSelect: true` sends `several: true` and keeps the old words in its title. `tests/test_cards.py` feeds the plugin's exact card, copied as `PLUGIN_CARD`, to the store, with and without the field, and checks that the answer reads "Title, Due date".

Removing `several` on a part, removing it on a one-question card, and removing the words each made a plugin test fail. A session that is already running keeps the old plugin.

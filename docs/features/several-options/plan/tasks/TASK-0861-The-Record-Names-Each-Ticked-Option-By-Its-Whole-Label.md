---
type: "[[task]]"
id: TASK-0861
aliases: ["TASK-0861"]
title: "The record names each ticked option by its whole label"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
parent: "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: ["[[TST-0131-The-Card-Store-And-Cockpit-Ask-Take-Several-Options]]", "[[TST-0132-The-Bar-Ticks-Several-Options-By-Mouse-And-By-Keyboard]]", "[[TST-0133-The-Question-Dialogs-Multi-Select-Reaches-The-Card]]"]
---

# The record names each ticked option by its whole label

When Edwin ticks "Python: 3.11" and "Python: 3.12", the note, the message to the agent, the preview and the bar name both in full. Today they say "Python, Python". Both reviewers of [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] found this (its "Review" section).

The cause is that the plugin joins label and description into one text, "label: description", and the record then cuts that text at the first ": ".

## Definition of Done

- [ ] For a question that takes several options, the plugin sends the dialog's own labels as `labels`, beside `options`, on the card or on the entry of `parts`. The shape is in the feature note, "The contract".
- [ ] The sidecar stores `labels` and names a ticked option by its label. It drops `labels` without refusing the card when it is not a list of the same length as the options, or when a label is not how its option begins.
- [ ] Without `labels` (`cockpit ask`, an older plugin, a stored card), options are named as today, unless two options of the question would get the same name. Then every option of that question is named by its full text.
- [ ] The bar uses the same names, in the list of questions, on the option rows, in the line about an owed note and in the sentence after sending.
- [ ] Two dialog labels "Python: 3.11" and "Python: 3.12", a dialog label over 60 characters, and `--option "Phase 1: bar" --option "Phase 1: store"` each have a test, on a card with one question and on one with several, for the note line, the message and the preview. Removing the fix makes them fail.
- [ ] Asking the same question again in the same session with other options, or with `several` changed, replaces the waiting card with the new one, from `cockpit ask` and from the dialog. The first card is withdrawn with the reason that it was asked again. Asking again with nothing changed returns the same card, as today. The warning in `cmd_ask` then names only an older cockpit.
- [ ] An option number that is `true` or `1.7` is refused, not read as 1.
- [ ] TST-0131, TST-0132 and TST-0133 no longer say that their cases do not exist yet, and they name the new ones.
- [ ] The change note and the register row `shell.agents.cards` name `labels`. The full suites pass, and their counts are in the feature's Verification section.

## Notes

- A label with a comma stays in double quotes, one with "(Recommended)" keeps it, and an option with no description is still cut at 120 characters. The rule against equal names comes after that cut.
- A question that takes one option keeps its behaviour and its record.

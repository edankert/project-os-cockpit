---
type: "[[task]]"
id: TASK-0859
aliases: ["TASK-0859"]
title: "cockpit ask can ask for several options, and can say what the card could not hold"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]", "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"]
parent: "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
effort: "M"
due: ""
depends: ["[[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One]]", "[[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks]]"]
blocks: []
related: []
tests: ["[[TST-0131-The-Card-Store-And-Cockpit-Ask-Take-Several-Options]]", "[[TST-0133-The-Question-Dialogs-Multi-Select-Reaches-The-Card]]"]
---

# cockpit ask can ask for several options, and say what the card could not hold

An agent files a question that takes several options with `--several`. With `--wanted` it also says what it wanted to ask and the card could not hold, such as a number, a date or a form. The texts that tell an agent how to ask name both.

## Definition of Done

- [x] `cockpit ask --several` files a one-question card with `several: true`. With `parts` in `--json` the flag is an error, which says to set `"several": true` on each question.
- [x] `"several": true` in `--json` works on the card and on each entry of `parts`.
- [x] `cockpit ask --wanted "<what>"` and `"wanted"` in `--json` store the words on the card. A blank value is not stored. More than 200 characters is refused with the limit named, and so is a value that is not text.
- [x] `wanted` is not in the bar, the note's Decision record, the preview or the message to the session. A test files a card with a rare word in `wanted`, answers it, and looks for that word in each.
- [x] When the sidecar's reply lacks `several` or `wanted` after it was sent, the command says on standard error that the card was stored without it. The line names both causes: the question was already filed without it (with the `cockpit withdraw` command to ask again), or the cockpit runs an older version and must be restarted. The card is still filed and the exit code stays 0.
- [x] `cockpit ask --help` explains both flags and shows an example of each. A test reads the help.
- [x] The message an agent gets when its dialog became a card (`dialogRefusal`) has one more short sentence: use `cockpit ask --wanted` when the question wanted something the card cannot hold. Its last words stay "then end your turn.", which an existing test holds.
- [x] The reminder for a question left in the terminal (`REMINDER`) names `--several` and `--wanted`.
- [x] `tools/instructions/COCKPIT.md` has the section "Asking the owner a question" from [[TASK-0768]], with the two sentences below added after its paragraph "How to ask". `tools/skills/cockpit-driving/SKILL.md` points to that section in one sentence.
- [x] `LLM_BRIEF.md` says under "Typical Commands" how to ask Edwin through the bar, with both flags.
- [x] The command that counts `wanted` ([[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]], "What the card could not hold") is run against a store with one such card, and lists it.
- [x] The commands of [[TST-0131-The-Card-Store-And-Cockpit-Ask-Take-Several-Options|TST-0131]] and [[TST-0133-The-Question-Dialogs-Multi-Select-Reaches-The-Card|TST-0133]] pass.

## Steps

- [x] `src/project_os_cockpit/cli.py`: `_ask_parser`, `_ask_body`, `cmd_ask` and the text at the top of the file.
- [x] `src/project_os_cockpit/cards.py`: store `wanted` in `CardStore.file`.
- [x] `desktop/plugin/claude-code/hooks/register.ts`: `dialogRefusal` and `REMINDER`.
- [x] `tools/instructions/COCKPIT.md`, `tools/skills/cockpit-driving/SKILL.md` and `LLM_BRIEF.md`. The template ships neither of the first two, so a sync reports no divergence.
- [x] Tests: `tests/test_cli_ask.py`, `tests/test_cards.py`, and `ask-dialog.test.ts` and `reminder.test.ts` in `desktop/plugin/claude-code/tests/`.

## Acceptance checks reopened

None.

## Text to propose to project-os

This reaches the other projects, and is not done in this repository. The rule for asking through the bar is not in the template yet. It is a proposal on the branch `cockpit-ask-proposal` of project-os-dev, commit 326e19c, and [[TASK-0768]] holds its text. That branch calls it ISS-0112, a number that project-os-dev has since given to another issue, so it needs a new one. These two sentences belong after its paragraph "How to ask":

> When the owner may choose several options, add `--several`, or `"several": true` to that question in the JSON. When you wanted something the card cannot hold, such as a number, a date or a form, file the nearest question and say what you wanted with `--wanted "a date"`.

They must reach the projects with or after the release that copies the new `cockpit` command there, because an older command rejects the flags.

## Notes

- `wanted` is for the count only. It asks Edwin nothing.
- `GET /api/cockpit/cards` may return `wanted` with the rest of the card. The bar does not draw it.

## Outcome

Built on 2026-12-29 in `cli.py`, `cards.py` and `register.ts`, with the texts in `COCKPIT.md`, the cockpit-driving skill and `LLM_BRIEF.md`. `cockpit ask --help` now ends with one example of each flag.

The counting command from FEAT-0190 was run with `HOME` set to a scratch folder holding one store with one `wanted` card, and it listed that card. No real `cards.json` was touched.

Each new guard was removed once and a test failed: the `--several` with `parts` error, both "was stored without" warnings, the blank `wanted`, its length and type checks, the field being stored, and the two plugin texts.

One thing the contract does not say: asking again for a card that is already filed adds a new `wanted` to it, so the count is not lost. It does not turn a filed one-option card into a several-option one; the command then prints the "was stored without" line. That line first said only to restart the cockpit, which is wrong advice for a question that was already filed, so it now names both causes and how to ask again.

The `cockpit ask` example copied from TASK-0768 had lost a line break, which is restored in `COCKPIT.md`. The text to propose to project-os is not filed; it is still in this note.

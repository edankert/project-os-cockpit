---
type: "[[test]]"
id: TST-0130
aliases: ["TST-0130"]
title: "Several options are ticked in the bar, and the note and the agent get exactly those"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
scope: feature
level: acceptance
entrypoint: "A Claude session in a cockpit terminal, and the bar above it"
command: ""
last_verified: ""
covers: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
issues: []
tasks: []
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
area: ""
after: ["[[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question]]"]
tags: [test, acceptance, cards, bar, plugin]
---

# Several options are ticked in the bar

## Setup

- The cockpit was restarted after [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] was built.
- A Claude session was started in a cockpit terminal of this project (project-os-cockpit) after that restart.
- [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] is the note open in the cockpit, so the card from the question dialog is about it.
- `cockpit` is not a command on the terminal's path. In this project the agent runs `.venv/bin/cockpit`.
- Paste this to it: "Use your question dialog to ask me two questions at once. First: which export formats do you want, with CSV, JSON, PDF and HTML, several allowed. Second: which one is the default, with CSV and JSON, one allowed."

## Steps

1. Look at the first question on the card in the bar.
2. Click CSV. Then press `3` and `4`, and press `4` again.
3. Type "PDF only for the report" in the note box.
4. Go to the second question. Press `1`, then `2`. Go back to the first question.
5. Press `w` and read what the agent will receive. Press Accept.
6. Read the agent's next prompt, and the Decision record at the end of the note the card named.
7. Ask the agent to file one question with `cockpit ask --several` and three options. Look at Accept before you tick anything, tick all three, and press Accept.

## Expect

- Step 1: every option has a tick box. The question does not say "(any number may be chosen)".
- Step 2: CSV and PDF are ticked, and HTML is not.
- Step 4: the second question keeps only the last choice, JSON. The first still has CSV, PDF and your note.
- Step 5: the text names CSV and PDF with your note, and JSON for the second question.
- Step 6: the prompt and the note say the same as step 5.
- Step 7: Accept is off until the first tick. The record names all three options.

## Not this check

The automated tests cover old cards, an old plugin, a repaint while you tick, and `--wanted`.

## Agent pre-walk

This is not a mark. It was done on 2026-12-29 by the implementing agent, in headless Chrome with real mouse and key events, the built renderer, a sidecar of its own and a temporary copy of `docs/` as the served project. The running cockpit was not used, and nothing was filed into this repository's `.cockpit/cards.json`.

Three cards were filed with `cockpit ask`: one question with four options and several allowed, two questions with one of each kind, and one with nine long options. Each was looked at in a window of 1600 by 1000 and of 900 by 700 (the app's smallest), with the terminal pane closed.

What worked:

- Each option of a several-option question has a tick box. A click and a digit key tick and untick. Space and Enter toggle the focused option, also after a repaint. Digits typed in the note box are text.
- The several-question card kept each question's ticks and note. The list showed "CSV, PDF, HTML + note" and "JSON". The hint read "1–4 tick, any number" on the first question and "1–2 choose" on the second.
- Accept was off with nothing ticked. "What the agent receives" and the Decision record named exactly the ticked options, for all three cards.
- The `--wanted` words did not appear in the bar or the note.

Seen, and not changed, because the code is older than this feature:

- **The key hint "⌘⏎ accept" is only true inside a text box.** With the keyboard on the bar, ⌘⏎ did nothing in the harness. `barOnKey` in `renderer.ts` returns on any ⌘ key outside a text box. The `a` key and the Accept button work.
- **The bar is cramped in the smallest window.** The card's header wraps to four or five lines. On the two-question card about 65 pixels were left for the question, so the bar has to be scrolled to reach the options.

Not looked at: the light theme, the terminal pane open, a ticked option that asks for a note, and Claude Code's question dialog (steps 1 and 7 need a real session).

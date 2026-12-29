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
- A Claude session was started in a cockpit terminal after that restart.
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

---
type: "[[test]]"
id: TST-0103
aliases: ["TST-0103"]
title: "Each worker has a card in the right pane with its meters, current step, feature tasks and last notes"
status: active
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
scope: feature
level: acceptance
entrypoint: "The right pane's worker cards on the overview and on a note page, with a Claude session that starts an agent"
command: ""
last_verified: ""
covers: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
issues: []
tasks: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]", "[[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls]]", "[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[TASK-0706-The-Sidecar-Names-The-Worker-That-Comes-Next]]", "[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
area: ""
after: ["[[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
tags: [test, acceptance, workers, right-pane]
---

# Each worker has a card in the right pane with its meters, current step, feature tasks and last notes

## Purpose

Confirms what FEAT-0167 promises: one card per worker, four lines each, the tasks of the worker's feature as squares, a finished agent fading, the next worker dashed, and no band above the terminal.

## Setup

- The cockpit app restarted on a build with TASK-0703 to TASK-0707.
- This repository open, in a Claude session in the cockpit's terminal.

## Steps

1. Ask the session for a small piece of work on a task of a feature with several tasks, and to start one agent (for example the planner).
2. While both work, read their cards on the overview, then on a feature page.
3. When a permission prompt appears for either, read its card before answering.
4. Click the agent's card on the overview.
5. Let the agent finish, read its card, then send the next prompt.
6. Put in focus a feature whose tasks are all done, with no review verdict and an acceptance check not yet run. Read the cards.

## Expect

- Step 2: main's card comes first and the agent's next.
- Step 2: line 1 has a context ring, the name, the model and the cost.
- Step 2: line 2 says what the worker does and for how long.
- Step 2: line 3 shows the tasks of the worker's feature as squares, its own task ringed.
- Step 2: line 3's squares match the overview's: type colour, solid done, pulsing inverted in progress, hollow not started, same size.
- Step 2: line 4 shows the last two or three notes, each with read, edited or created, the ID, the title and the age.
- Step 2: the cards are the same on both pages.
- Step 2: the terminal sits directly under the centre, with no band above it.
- Step 3: line 2 reads "Waiting for your permission · <tool>" in red, and the card has a red outline.
- Step 4: the context above switches to the agent's note.
- Step 5: the finished agent's card fades, says "Done" and how long ago, and stays; after the next prompt it is gone.
- Step 6: a dashed teal card for the independent reviewer comes last and says "Reviews <FEAT> once you have run <TST>".
- Step 6: clicking the dashed card opens the feature.
- Throughout: each worker's colour is the same on its card and in its dots elsewhere.

## Not this check

- The context above the cards: [[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page|TST-0102]].
- A Codex worker's notes-touched squares; checked by the renderer tests, and by this check only if a Codex session is at hand.

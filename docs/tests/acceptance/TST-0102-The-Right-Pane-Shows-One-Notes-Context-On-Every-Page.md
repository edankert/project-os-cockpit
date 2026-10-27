---
type: "[[test]]"
id: TST-0102
aliases: ["TST-0102"]
title: "The right pane shows one note's context on every page, and finished rows fold into one line"
status: active
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
scope: feature
level: acceptance
entrypoint: "The right pane on the overview and on a feature page"
command: ""
last_verified: ""
covers: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
issues: []
tasks: ["[[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is]]", "[[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
area: ""
after: []
tags: [test, acceptance, right-pane, context]
---

# The right pane shows one note's context on every page, and finished rows fold into one line

## Purpose

Confirms what FEAT-0166 promises: the right pane shows one note's context on every page, its first line says whose note it is, and the finished rows of a mixed card fold into one line without being hidden.

## Setup

- The cockpit app restarted on a build with TASK-0702 and TASK-0708.
- This repository open, with a Claude session working on a task, so main has a note.

## Steps

1. Open the overview and read the right pane's top.
2. Open FEAT-0164 from the features page and read the right pane.
3. Find a card in FEAT-0164's context that mixes open and finished rows. Hover each square on its fold line, then click the line.
4. Scroll the context.

## Expect

- Step 1: the first line is main's dot, the ID of main's note in its type's colour, its title and "main's note".
- Step 1: its links and backlinks cards follow, and the record column is gone.
- Step 2: the first line names FEAT-0164 and says "the open note".
- Step 2: the cards look as they did before the build.
- Step 3: the finished rows are one line "▸ N done" with N squares, each the overview's square in its note's type colour.
- Step 3: each hover names its row, and the click shows every finished row in place. No row is missing.
- Step 4: the context scrolls on its own and its bottom edge fades.
- Throughout: no ID is link blue, and no row has a square or mark in front of it.

## Not this check

- The worker cards below the context: [[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane|TST-0103]].

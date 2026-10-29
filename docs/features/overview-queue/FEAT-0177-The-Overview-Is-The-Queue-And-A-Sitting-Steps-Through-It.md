---
type: "[[feature]]"
id: FEAT-0177
aliases: ["FEAT-0177"]
title: "Selecting an overview row puts its item in the bar, answering returns to the list with the next row selected, and a sitting steps through the list with the side panes hidden"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D10, round 3 scenarios 9 and 10"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "The overview's list of what waits on Edwin is the queue: selecting a row puts that item in the bar with its note above. Once answered he is back on the list, the answered row gone and the next selected; Esc goes back without answering. A sitting steps through the whole list with the side panes hidden, one item at a time, and a blocking permission prompt still reaches him."
requirements: []
tasks:
  - "[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]"
  - "[[TASK-0780-An-Overview-Row-Opens-In-The-Bar-And-Answering-Returns-To-The-List]]"
  - "[[TASK-0781-A-Sitting-Steps-Through-The-Queue-With-The-Side-Panes-Hidden]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
---

# The overview is the queue, and a sitting steps through it

## Goal

The overview's rows of what waits on Edwin are the queue. Selecting a row puts its item in the bar, and answering returns him to the list (D10). A sitting is the bar stepping through that list on its own, with the side panes hidden.

## Scope

- **The overview is the queue.** The left pane already lists what waits on Edwin by phase (FEAT-0165). Selecting a row opens the item's note and puts its card in the bar. There is no separate "Waiting on you" page.
- **Return to where you were (D10).**
  - Opened from a list (an overview row, a project card, a badge): once answered, back on that list, the answered row gone, the next row selected, and the bar says what was sent ("Done: FEAT-0021 is done.").
  - An item with several parts (a group of questions, a list of checks, a design round, a sitting) returns only after the last part is sent.
  - Esc goes back without answering; the item stays in the list.
  - An item that came to Edwin where he already was keeps him there.
  - A permission prompt answered from its project card never moves him.
  - While an item is open from a list, the bar's first line says where he came from and that Esc goes back.
- **A sitting.** Started from the quiet bar or the overview. The side panes hide, and the bar steps through the queue one item at a time. Triage happens here, one issue at a time, with the options the server allows for an issue at `triage`. Esc ends the sitting. A blocking permission prompt still reaches Edwin during it.

Out of scope: retiring or merging views (D7). Notifications with buttons and a "next decision" key are round 2's layers, not part of round 3.

## Acceptance

- Selecting an overview row opens its note and puts its card in the bar.
- Answering it returns to the overview with that row gone and the next row selected, and the bar names what was sent.
- Esc returns to the overview without answering, and the row is still there.
- A three-question group returns only after the third answer is sent.
- A sitting hides the side panes and shows one item at a time until the queue is empty or Esc is pressed; then the panes return.
- During a sitting, a permission prompt from any project still appears and can be answered.

## Findings

- FEAT-0165 and FEAT-0168 drew the rows under each phase on the overview's left pane.
- Round 3's page draws the queue in scenario 9 and a sitting in scenario 10; D10 was checked there by key.

## Open questions

- Does a sitting cover every project or only the open one? Round 3 draws the open project.

## Tasks

TASK-0779 to TASK-0781 are done; the order is in `plan/PLAN.md`. TASK-0781 assumes the open project only. [[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It|TST-0112]] walks the six acceptance lines, and Edwin has not walked it yet. Until FEAT-0174's `card_item.py` and FEAT-0175's `card_checks.py` land, an `accept` or `checks` card from a row is answered as a question: the answer is written into the note and the status does not change.

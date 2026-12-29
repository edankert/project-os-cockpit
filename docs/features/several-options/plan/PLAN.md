---
type: "[[plan]]"
title: "Delivery plan: a question on a card can take several options"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]", "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"]
implements: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: a question on a card can take several options

Five tasks, done one after the other. The store comes first because everything else sends to it or draws what it holds.

## Delivery sequence

1. [[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One|TASK-0856]]: `cards.py` and `server.py` store, check and write out several options. An old plugin's question becomes one too.
2. [[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options|TASK-0857]]: the bar draws the ticks and sends them.
3. [[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks|TASK-0858]]: the plugin sends `several` for the question dialog.
4. [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]]: `cockpit ask` gets `--several` and `--wanted`, and the texts for agents name them.
5. [[TASK-0860-The-Register-The-Change-Note-And-A-Look-At-The-Real-Bar|TASK-0860]]: the change note with the register rows, and a look at the real bar.

Each task adds its own tests in the same commit. The app may be restarted between any two tasks: every half-way state is one of the old-with-new cases in the feature's edge cases.

## Dependencies

- **Hard:** task 1 before every other task. Task 5 last.
- **Soft:** tasks 3 and 4 both change `register.ts`, so do them in order.
- **Not blocked by** [[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box|FEAT-0184]], which is at review. This feature changes the same card, so do not undo its layout.

## Open questions

None. The readings taken are under "Assumptions" in the feature note.

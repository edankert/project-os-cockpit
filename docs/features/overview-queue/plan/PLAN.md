---
type: "[[plan]]"
title: "Delivery plan: the overview is the queue, and a sitting steps through it"
status: active
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the overview is the queue, and a sitting steps through it

Three tasks, built last among the bar features so the queue has every card kind to step through.

## Delivery sequence
1. [[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin|TASK-0779]]: the sidecar makes a card for any overview row.
2. [[TASK-0780-An-Overview-Row-Opens-In-The-Bar-And-Answering-Returns-To-The-List|TASK-0780]]: an overview row opens in the bar, and answering returns to the list (D10).
3. [[TASK-0781-A-Sitting-Steps-Through-The-Queue-With-The-Side-Panes-Hidden|TASK-0781]]: a sitting.

## Dependencies
- **Hard:** FEAT-0174's TASK-0771 and FEAT-0175's TASK-0773 (the card kinds a row becomes).
- Touches `renderer.ts`, `answer-bar.ts` and `phase-list.ts`; nothing else should be editing the bar's code while it runs.

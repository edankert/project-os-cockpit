---
type: "[[task]]"
id: TASK-0780
aliases: ["TASK-0780"]
title: "An overview row opens in the bar, and answering returns to the list with the next row selected"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D10"]
parent: "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"
effort: "M"
due: ""
depends: ["[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]"]
blocks: ["[[TASK-0781-A-Sitting-Steps-Through-The-Queue-With-The-Side-Panes-Hidden]]"]
related: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
tests: ["[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
---

# An overview row opens in the bar, and answering returns to the list with the next row selected

Selecting a row on the overview opens the item's note and puts its card in the bar. Once Edwin answers, he is back on the overview, the row is gone and the next row is selected. Esc goes back without answering (D10).

## Definition of Done
- [x] Selecting an overview row opens its note and puts its card in the bar.
- [x] Answering returns to the overview with that row gone and the next row selected, and the bar names what was sent, such as "Done: FEAT-0021 is done."
- [x] Esc returns to the overview without answering, and the row is still there.
- [x] An item with several parts returns only after the last part is sent.
- [x] An item that came to Edwin where he already was keeps him there. A permission prompt answered from its project card never moves him.
- [x] While an item is open from a list, the bar's first line says where he came from and that Esc goes back.
- [x] `desktop/tests/overview-queue.test.mjs` covers each line.

## Files it touches
- `desktop/src/renderer/phase-list.ts`: the row's click.
- `desktop/src/renderer/renderer.ts`: the "came from" state and the return.
- `desktop/src/renderer/answer-bar.ts`: the bar's first line and the "Done" line.
- `desktop/src/renderer/renderer.css`.
- `desktop/tests/overview-queue.test.mjs` (new).

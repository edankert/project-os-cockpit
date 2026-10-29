---
type: "[[task]]"
id: TASK-0781
aliases: ["TASK-0781"]
title: "A sitting steps through the queue with the side panes hidden"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 10"]
parent: "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"
effort: "M"
due: ""
depends: ["[[TASK-0780-An-Overview-Row-Opens-In-The-Bar-And-Answering-Returns-To-The-List]]"]
blocks: []
related: []
tests: ["[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
---

# A sitting steps through the queue with the side panes hidden

A sitting is the bar stepping through the overview's queue on its own, one item at a time, with the side panes hidden so the note has the room. Triage happens here.

## Definition of Done
- [x] A sitting starts from the quiet bar or the overview.
- [x] It hides the side panes and shows one item at a time until the queue is empty or Esc is pressed; then the panes return.
- [x] An issue at triage is answered with the moves the server allows at `triage`.
- [x] During a sitting, a permission prompt from any project still appears and can be answered.
- [x] A three-question group moves on only after the third answer is sent.
- [x] `desktop/tests/sitting.test.mjs` covers each line.
- [x] A TST note under `docs/tests/acceptance/` walks FEAT-0177's six acceptance lines. Its ID is allocated by the main session.

## Files it touches
- `desktop/src/renderer/renderer.ts`: hide and restore the side panes.
- `desktop/src/renderer/answer-bar.ts`: the sitting's progress line.
- `desktop/src/renderer/renderer.css`.
- `desktop/tests/sitting.test.mjs` (new), `docs/tests/acceptance/TST-####-*.md` (new).

## Notes
- **Assumption (FEAT-0177 open question 1):** a sitting covers the open project only, as round 3 draws it. Covering every project is a later change.

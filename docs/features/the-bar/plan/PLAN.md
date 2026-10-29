---
type: "[[plan]]"
title: "Delivery plan: the bar above the terminal is where you answer"
status: active
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the bar above the terminal is where you answer

Seven tasks. The first four record code that was written before it had a task: the card store, the bar, its styles and its node tests. The last three are what remains.

## Delivery sequence
1. [[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note|TASK-0756]] (doing): the sidecar's card store, its three routes, and the Decision record line. One defect left: the prompt to the asking session always says Edwin answered.
2. [[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key|TASK-0757]] (doing): the bar itself, in `answer-bar.ts` and a block in `renderer.ts`.
3. [[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px|TASK-0758]] (doing): the bar's styles, measured at 700 px.
4. [[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node|TASK-0759]] (doing): node tests for the bar, plus one for its wiring.
5. [[TASK-0760-The-Status-Row-And-The-Review-Desk-Use-The-Five-Answers|TASK-0760]]: the status row and the review desk renamed to the five answers. Independent of 1 to 4 by file except `renderer.ts`, where it edits only the review desk.
6. [[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place|TASK-0761]]: one table per side for card kinds, so FEAT-0174 to FEAT-0176 add files rather than branches.
7. [[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked|TASK-0762]]: the acceptance check, walked after a restart.

## Dependencies
- **Hard:** FEAT-0170 (who answered) and FEAT-0171 (a sidecar for every live session), both built.
- **Before fanning out:** commit tasks 1 to 4. Agents working from separate worktrees must start from a commit, not from this tree's uncommitted files.
- TASK-0761 must land before FEAT-0174, FEAT-0175 and FEAT-0176 start, or they edit the same three functions.

## Open questions
- See FEAT-0172, Open questions 3 to 5.

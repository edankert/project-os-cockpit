---
type: "[[plan]]"
title: "Delivery plan: a proposed edit, a whole item or a design round is judged from the bar"
status: active
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: a proposed edit, a whole item or a design round is judged from the bar

Four tasks, one per kind of judgment, each in its own new files through FEAT-0172's kind table (TASK-0761).

## Delivery sequence
1. [[TASK-0769-A-Proposed-Edit-Is-Drawn-In-The-Note-As-A-Tracked-Change|TASK-0769]]: a proposed edit drawn as a tracked change.
2. [[TASK-0770-An-Accepted-Edit-Is-Applied-By-The-Agent-And-The-Card-Closes-When-The-Note-Matches|TASK-0770]]: the agent applies an accepted edit; the card closes when the note matches. Needs FEAT-0173's TASK-0764.
3. [[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar|TASK-0771]]: a whole item accepted or sent back. Needs TASK-0760's words. **Blocked for features at review** on Edwin's answer (REQ-0026; see the task).
4. [[TASK-0772-A-Design-Rounds-Board-Is-Chosen-And-Its-Comments-Sent-From-The-Bar|TASK-0772]]: a design round. May wait for FEAT-0176's ADR (TASK-0776) if a board click needs a message from the frame.

## Dependencies
- **Hard:** FEAT-0172's TASK-0761.
- 1, 3 and 4 touch different new files and can run in parallel with each other.

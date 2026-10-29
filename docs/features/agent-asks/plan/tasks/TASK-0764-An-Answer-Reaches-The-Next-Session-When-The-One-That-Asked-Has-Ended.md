---
type: "[[task]]"
id: TASK-0764
aliases: ["TASK-0764"]
title: "An answer reaches the next session in the project when the session that asked has ended"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], rule 4"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]"]
blocks: ["[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]", "[[TASK-0770-An-Accepted-Edit-Is-Applied-By-The-Agent-And-The-Card-Closes-When-The-Note-Matches]]", "[[TASK-0782-A-Card-With-An-Assumption-Lapses-After-24-Hours]]"]
related: ["[[FEAT-0158-A-Dispatched-Prompt-Is-Submitted-Not-Typed]]"]
tests: []
---

# An answer reaches the next session in the project when the session that asked has ended

An answer to a card goes to the session that asked only while that session is live. If it has ended, the card is marked `delivery: waiting` and nothing picks it up. This task delivers it to the next Claude session started in the project.

## Definition of Done
- [ ] When the next Claude session in the project starts and its SessionStart reaches the sidecar, each waiting answer is delivered to it, oldest first. Each is then marked sent, naming the session that received it.
- [ ] An answer is delivered once, never to two sessions.
- [ ] A session that ends before its delivery is typed in leaves the answer waiting again, using the tracker's existing delivery moves (FEAT-0158).
- [ ] The prompt names who answered (TASK-0756's last open line, if it is not already fixed there).
- [ ] `tests/test_card_delivery.py` covers each line.

## Files it touches
- `src/project_os_cockpit/server.py`: `after_card_answer`, and the hook-ingest branch that reads `hook_event_name`.
- `src/project_os_cockpit/cards.py`: a query for waiting deliveries, and the delivery fields.
- `tests/test_card_delivery.py` (new).

## Notes

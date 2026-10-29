---
type: "[[task]]"
id: TASK-0764
aliases: ["TASK-0764"]
title: "An answer reaches the next session in the project when the session that asked has ended"
status: done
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
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# An answer reaches the next session in the project when the session that asked has ended

An answer to a card goes to the session that asked only while that session is live. If it has ended, the card is marked `delivery: waiting` and nothing picks it up. This task delivers it to the next Claude session started in the project.

## Definition of Done
- [x] When the next Claude session in the project starts and its SessionStart reaches the sidecar, each waiting answer is delivered to it, oldest first. Each is then marked sent, naming the session that received it (`delivery: {state: sent, did, session}`). Only a SessionStart the cockpit plugin sent counts, because only such a session can have a prompt submitted; a compaction is the same session carrying on and takes nothing.
- [x] An answer is delivered once, never to two sessions. One lock covers handing out waiting answers and `after_card_answer`; six sessions starting at once get one delivery between them.
- [x] A session that ends before its delivery is typed in leaves the answer waiting again, using the tracker's existing delivery moves (FEAT-0158). At its SessionEnd the tracker holds the delivery as "the session ended"; the card goes back to `waiting`, naming the session and delivery it left, and the held delivery is cancelled so a resumed session cannot also run it. A delivery the plugin had already claimed is left alone, because its turn may have run.
- [x] The prompt names who answered. `cards.delivery_text` already said "Edwin" only for a signed answer, so TASK-0756's open line was fixed there; a test now covers it. A session that did not ask is told the card was "a card an earlier session in this project filed".
- [x] `tests/test_card_delivery.py` covers each line (8 tests).

## What was built
- `server.py`: `deliver_waiting_answers` and `requeue_undelivered_answers` beside `after_card_answer`, called from the hook-ingest branch on SessionStart and SessionEnd.
- `cards.py`: `CardStore.deliveries(state)`, the answered cards in one delivery state, oldest answer first; `delivery_text(card, to_session)`.
- Live, 2026-10-29: in a scratch project with a scratch sidecar, a session was ended with `/exit`, its card was answered, and a new session started with no prompt typed. Its first prompt was the answer, beginning "Edwin answered a card an earlier session in this project filed".

## Files it touches
- `src/project_os_cockpit/server.py`: `after_card_answer`, and the hook-ingest branch that reads `hook_event_name`.
- `src/project_os_cockpit/cards.py`: a query for waiting deliveries, and the delivery fields.
- `tests/test_card_delivery.py` (new).

## Notes

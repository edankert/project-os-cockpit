---
type: "[[task]]"
id: TASK-0707
aliases: ["TASK-0707"]
title: "A finished agent's card fades and stays until the next prompt, the next worker has a dashed card, and FEAT-0167's criteria are proved"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: ["[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[TASK-0706-The-Sidecar-Names-The-Worker-That-Comes-Next]]"]
blocks: []
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# A finished agent's card fades and stays until the next prompt, the next worker has a dashed card, and FEAT-0167's criteria are proved

The last part of the worker cards, and the close-out work for FEAT-0167.

## Definition of Done

- [x] A finished agent's card fades and stays until Edwin's next prompt, then goes. *Evidence:* the sidecar keeps `agents_done` until the next `UserPromptSubmit` and then drops them with their tickets (`agent_hooks.py`; until now they went after 60 s). The cards draw what is served and keep no clock of their own: `WORKER_DONE_MS`, `nextDoneExpiry` and `scheduleDoneExpiry` are gone. The fade is TASK-0703's `opacity: 0.55`, and line 2 says "Done 5 min ago".
- [x] With `next_worker` served, a dashed card follows the others, in that worker's colour, its line 2 saying what it will do and what it waits for. *Evidence:* `nextWorkerCard` in `worker-cards.ts` and `buildNextWorkerCard` in `renderer.ts`: a dashed border in `--wc`, the name and `next` on line 1, the sidecar's `text` on line 2 with each ID in its type's colour, wrapping so what it waits for is never cut off. It shows with or without a live session, because what it waits for is often the person. A click or Enter opens the feature. A screenshot of the card against the built stylesheet showed it teal and dashed after a faded card.
- [x] Renderer tests: the fade; the card going at the next prompt; the dashed card; none when `next_worker` is null. *Evidence:* three tests in `desktop/tests/worker-cards.test.mjs` (one replacing the one-minute test), and `test_a_stopped_agent_is_served_until_the_next_prompt` in `tests/test_session_tickets.py`. Desktop 262 passed, pytest 2378 passed, 16 skipped. Twelve mutations each failed a test, among them the prompt keeping finished agents, `Stop` clearing them, a running agent's tickets dropped at the prompt, a one-minute clock in the cards, no dashed card, a solid border, another colour, and a card that opens nothing.
- [x] Each of FEAT-0167's 11 criteria is ticked with its proof in the feature's Verification section. *Evidence:* FEAT-0167, "Verification", one line per criterion naming its tests.
- [x] TST-0103 is matched to what was built and moved from `draft` to `active`. *Evidence:* step 6 asks for an acceptance check not yet run, since an acceptance check never reaches `passing`; step 5 expects "Done" and how long ago; step 6 expects the dashed card last, teal, and opening the feature. `release-test.py --check` still reports its 14 earlier warnings and none for TST-0103.
- [x] A change note for this task, with the register's worker-cards row updated in the same commit. *Evidence:* [[CHG-20261027-A-Finished-Agent-Stays-Until-The-Next-Prompt-And-The-Next-Worker-Has-A-Dashed-Card]]; dated lines on `shell.agents.worker-cards`, `api.read.state` and `api.read.next-worker`, and a log line.

## Notes

- **A defect in TASK-0706, fixed here.** TASK-0706 made the reviewer wait for each manual test covering the feature that was not `passing`. An acceptance test never reaches `passing`: it rests at `active`, and its verdict is in the release ledger (STATUSES.md, ADR-0037). So the reviewer would have waited for TST-0103 forever. An acceptance test now counts as run when no platform's ledger still owes it, by `ledger.owed`, the predicate the release gate reads. `test_an_acceptance_test_has_been_run_when_no_ledger_owes_it`; three more mutations each fail it.

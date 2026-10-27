---
type: "[[task]]"
id: TASK-0706
aliases: ["TASK-0706"]
title: "The sidecar names the worker that comes next from the focus item's lifecycle, with what it will do and what it waits for, and serves it on /api/cockpit/state"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]"]
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# The sidecar names the worker that comes next from the focus item's lifecycle, with what it will do and what it waits for, and serves it on /api/cockpit/state

New data: the worker that comes next. One rule for now (FEAT-0167, decision 4): a feature in focus waiting for review gets the independent reviewer. Python only. Open question 1 on FEAT-0167 may add rules; build the one rule without waiting.

## Definition of Done

- [x] A function that, given the focus item and the notes, returns the next worker or none: its type, its colour key, the note it will work on, what it will do, and what it waits for. *Evidence:* `next_worker.next_worker` in `src/project_os_cockpit/next_worker.py` returns `type`, `colour`, `on` (`id`, `type`, `title`, `rel`), `does`, `waits_for`, `waits_on` (the test IDs) and `text`, the two joined as line 2 reads ("Reviews FEAT-0163 once you have run TST-0099").
- [x] The rule: a focus feature at `review`, or whose tasks are all done and whose review verdict is empty, gives the independent reviewer, "Reviews <FEAT>". If the feature's manual acceptance check is not `passing`, it waits for "you have run <TST>". *Evidence:* a manual test is one with no `command:` (`_is_manual_test`, ADR-0034) that `covers:` the feature (`_test_feature_ids`, ADR-0032); every such test not `passing` is named, and a retired or superseded one is not. Two read "TST-0001 and TST-0003", three "TST-0001, TST-0002 and TST-0003". A cancelled task counts as finished; a feature with no tasks does not. *(Corrected 2026-10-27 by [[TASK-0707]], [[CHG-20261027-A-Finished-Agent-Stays-Until-The-Next-Prompt-And-The-Next-Worker-Has-A-Dashed-Card]]: an acceptance test never reaches `passing`, because it rests at `active` and its verdict is in the release ledger. It now counts as run when no platform's ledger still owes it, by `ledger.owed`. Any other manual test still counts as run when it is `passing`.)*
- [x] Any other state gives none. *Evidence:* a feature with a verdict, with work left, with no tasks, or cancelled gives none; so does a task in focus, even at `review`, and no focus. Added, from FEAT-0167's definition of the next worker ("before it has started"): while an independent reviewer is running in the session, none is named, because it already has its own card. One that finished in the last minute does not count.
- [x] `/api/cockpit/state` serves it as `next_worker`, or null. *Evidence:* the state route, whether or not a session is live; a failure logs and serves null. `test_the_state_route_serves_next_worker`.
- [x] Tests: the review case; the case waiting for the acceptance check; a feature with a verdict already gives none; a task in focus gives none; a missing focus gives none. *Evidence:* 11 tests in `tests/test_next_worker.py`; pytest 2377 passed, 16 skipped. Fourteen mutations each failed one, among them any focus type allowed, the verdict ignored, `review` ignored, a feature with no tasks counted as finished, a running reviewer ignored, automated or passing tests waited for, and the route not serving it.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the next worker on `/api/cockpit/state`, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* the new `api.read.next-worker` row and its 2026-10-27 log line; [[CHG-20261027-The-Sidecar-Names-The-Worker-That-Comes-Next]].

## Steps

- [x] Read how the focus item is resolved for the Now item (TASK-0691) and reuse it. *Evidence:* `next_worker` calls `now_trail._focus_record` on `focus_block`, the most specific focus slot first, and `now_trail._feature_tasks` for the feature's tasks, the list line 3 draws.

## Notes

- The words come from the sidecar, so the cockpit and any other reader (Deck) say the same thing.

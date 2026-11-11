---
type: "[[task]]"
id: TASK-0809
aliases: ["TASK-0809"]
title: "A worker card says when the issue its worker is on waits on your check, and the next-worker card names the close-out that follows it"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Edwin 2026-11-11: 'Any issue owing a check by me, should be identified as such in the overview and as part of the worker overview.'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: ["[[TASK-0808-The-Overview-Lists-Each-Open-Issue-That-Waits-On-Your-Check]]"]
blocks: []
related: ["[[TASK-0706-The-Sidecar-Names-The-Worker-That-Comes-Next]]"]
tests: []
---

# A worker card says when its issue waits on your check

A worker card names the note its worker is on, but nothing on it says that note is an issue waiting for Edwin to try the fix. After this task the card has a line "ISS-0364 waits on your check", with the check on hover. When the focus item is such an issue, the dashed next-worker card says "Closes ISS-0364 once you have done its check".

"Waits on your check" is TASK-0808's rule: a non-empty `check:` on an issue that is not at a terminal status.

## My reading of "the worker overview"

Three places show workers, and this task changes the three that are about what one worker is on:

1. **The worker cards in the right pane** (`shell.workers.cards`): a card whose worker is on such an issue gets the line. That covers main, which is on the Now item, and every agent, which is on the note it last wrote.
2. **Now, in detail on the overview** (`shell.overview.now-detail`): it draws one card per worker from the same data, so it gets the same line.
3. **The next-worker card**: it is the only card that reads the focus item without a worker on it. Today it has one rule, the independent reviewer for a built feature. A focus issue waiting on your check gets a second rule: main comes next, to close the issue once you have done the check. Main is named because closing an issue is the agent's close-out step (`STATUSES.md`, issue `fixed`).

The project cards' count is TASK-0810.

## Definition of Done

- [x] In `/api/cockpit/state`, a worker's `on` carries `check`, the check text, when its note is an issue waiting on your check; otherwise `on` has no `check` key. *Evidence:* `now_trail.enrich_workers` reads `owner_check.issue_check`. `test_a_worker_on_an_issue_that_waits_on_your_check_carries_it` in `tests/test_worker_squares.py`: main and an agent on ISS-0003 carry it; agents on a fixed issue and on an open issue with no check do not.
- [x] `next_worker` names main for a focus issue waiting on your check: `does` "Closes ISS-…", `waits_for` "you have done its check", `check` the text, and `text` "Closes ISS-… once you have done its check". The reviewer rule for features is unchanged. *Evidence:* `next_worker._closes_issue`; two new tests in `tests/test_next_worker.py` compare the whole answer, and give None for a missing check, an empty one and a fixed issue. The file's other tests pass unchanged.
- [x] A worker card, and its card in Now, in detail, draws "ISS-… waits on your check" under line 2, with the check text on hover. A card on any other note draws no such line. The dashed card's hover gives the check text. *Evidence:* `workerCheckLine` in `worker-cards.ts`; `buildWorkerCard` draws `.wk-card-check` under line 2, hidden when empty; `buildNowDetailCard` draws `.nd-check` under the title; `nextWorkerCard` ends its hover with "The check: …". Tests in `desktop/tests/worker-cards.test.mjs` (two) and `desktop/tests/now-detail.test.mjs` (one).
- [x] Sidecar and renderer tests that fail without the change; the capability register's rows for the worker cards, Now, in detail and `api.read.state` say so. *Evidence:* the new sidecar tests fail with `now_trail.py` and `next_worker.py` reverted; the new renderer tests fail with the renderer files reverted, and the two worker-card tests fail with `check` alone dropped from `worker-cards.ts`. Register: `shell.agents.worker-cards`, `shell.pages.overview` (Now, in detail), `api.read.state` and `api.read.next-worker`. Change note: [[CHG-20261111-Issues-That-Wait-On-Your-Check-Show-On-The-Overview-And-The-Worker-Cards]].

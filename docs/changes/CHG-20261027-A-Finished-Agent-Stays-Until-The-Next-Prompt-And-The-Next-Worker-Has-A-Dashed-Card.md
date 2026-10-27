---
type: "[[change]]"
id: CHG-20261027-A-Finished-Agent-Stays-Until-The-Next-Prompt-And-The-Next-Worker-Has-A-Dashed-Card
title: "A finished agent's card stays until the next prompt, and the worker that comes next has a dashed card"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "54dbe2c"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py", "src/project_os_cockpit/next_worker.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/worker-cards.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Sidecar-Names-The-Worker-That-Comes-Next]]", "[[CHG-20261027-A-Worker-Cards-Third-Line-Shows-The-Tasks-Of-Its-Feature]]"]
---

# A finished agent's card stays until the next prompt, and the next worker has a dashed card

## Summary

Two changes to the worker cards in the right pane finish FEAT-0167's build:

- **A finished agent's card stays until your next prompt.** It is faded and says "Done" and how long ago. It used to go after one minute.
- **The worker that comes next has a dashed card** after the others, in that worker's colour. It says what the worker will do and what it waits for, for example "Reviews FEAT-0167 once you have run TST-0103". A click opens the feature.

This also fixes a defect in yesterday's next-worker rule (TASK-0706): it would have waited for an acceptance test forever.

## Impact

- **The worker cards** (right pane, every page): a finished agent's card stays until the next prompt. A dashed card for the next worker appears last, whether or not a session is live, because what it waits for is often you.
- **The sidecar**: `agents_done` on `/api/cockpit/state` and `/api/cockpit/sessions` lists the agents that stopped since the last prompt, and empties at the next prompt. It listed the agents that stopped in the last minute.
- **The next worker's wait**: an acceptance test counts as run when no platform's release ledger still owes it.
- **Capability register**: `shell.agents.worker-cards`, `api.read.agents`, `api.read.state` and `api.read.next-worker` gain dated lines.

## The finished agent

The sidecar keeps each agent that stopped, with the notes it touched, until the next `UserPromptSubmit` from that session. Then it drops them all, and their notes with them. An agent still running at that prompt keeps its notes. The cards draw what the sidecar serves and keep no clock of their own, so the one-minute timer in the renderer is gone.

## The dashed card

- **Line 1**: the worker's name (`independent-reviewer`) and `next`, in its colour.
- **Line 2**: the sidecar's words, with each note ID in its type's colour. The line wraps, so what it waits for is never cut off, and an ID is never split across lines.
- **Hover**: "independent-reviewer comes next and has not started. Reviews FEAT-0167: Each worker has a card. It waits until you have run TST-0103."
- **When**: whenever `/api/cockpit/state` serves `next_worker`. Today that means a feature in focus at `review`, or with every task finished and no review verdict (FEAT-0167, decision 4).

## The defect fixed

TASK-0706 made the reviewer wait for each manual test covering the feature that was not `passing`. An acceptance test never reaches `passing`. It rests at `active`, and its verdict is recorded in the release ledger, per platform (STATUSES.md, ADR-0037). So the dashed card would have said "once you have run TST-0103" even after TST-0103 had been walked.

An acceptance test now counts as run when no platform with a ledger still owes it, by `ledger.owed`, the same check the release gate uses. A repository with no ledger has recorded no run. Any other manual test still counts as run when it is `passing`.

## Who notices

- **Edwin**, after restarting the app. With this repository's focus on FEAT-0167, whose tasks are now all done, the dashed card says "Reviews FEAT-0167 once you have run TST-0103".
- **Deck** reads `agents_done` for longer than before; every other field keeps its meaning.

## Verification

- **Tests:** desktop 262 passed; pytest 2378 passed, 16 skipped.
- **New and changed tests:** three renderer tests in `desktop/tests/worker-cards.test.mjs` cover the fade, the dashed card, and no card when nothing is next. The one-minute test is replaced. `test_a_stopped_agent_is_served_until_the_next_prompt` replaces the one-minute sidecar test, and `test_an_acceptance_test_has_been_run_when_no_ledger_owes_it` covers the fix.
- **Mutations:** 15 mutations each failed a test.
  - Twelve covered the fade and the card, among them the prompt keeping finished agents, `Stop` clearing them, a running agent's notes dropped at the prompt, a one-minute clock in the cards, no dashed card, a solid border, the wrong colour, and a card that opens nothing.
  - Three covered the ledger rule: the ledger ignored, one platform enough, and no ledger counted as run.
- **Screenshot:** two mock cards rendered against the built stylesheet showed the faded card and the dashed teal card, with its line wrapping whole IDs.
- **FEAT-0167's 11 criteria** each name their tests in the feature's Verification section. TST-0103 is `active` and matches what was built. Edwin has not walked it yet.

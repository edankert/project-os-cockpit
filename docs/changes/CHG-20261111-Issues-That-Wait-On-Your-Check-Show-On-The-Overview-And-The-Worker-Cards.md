---
type: "[[change]]"
id: CHG-20261111-Issues-That-Wait-On-Your-Check-Show-On-The-Overview-And-The-Worker-Cards
title: "An open issue that waits on your check by hand is listed on the overview, named on its worker's card and counted on its project's card"
status: merged
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source: ["[[TASK-0808-The-Overview-Lists-Each-Open-Issue-That-Waits-On-Your-Check]]", "[[TASK-0809-A-Worker-Card-Says-When-Its-Issue-Waits-On-Your-Check]]", "[[TASK-0810-A-Project-Card-Counts-The-Issues-That-Wait-On-Your-Check]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/owner_check.py", "src/project_os_cockpit/verification_owed.py", "src/project_os_cockpit/now_trail.py", "src/project_os_cockpit/next_worker.py", "src/project_os_cockpit/project_row.py", "desktop/src/ipc/project-facts.ts", "desktop/src/renderer/worker-cards.ts", "desktop/src/renderer/now-detail.ts", "desktop/src/renderer/project-health.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overview-Lists-The-Walks-And-Reviews-That-Wait-On-You]]"]
---

# Issues that wait on your check show on the overview and the worker cards

## Summary

The overview's "Waiting on you to verify" now lists each open issue whose fix waits for you to try it by hand. Each row has the issue's ID and title, and under them the check in the issue's own words, such as *"On an iPad, connect a trainer, force-quit the app, relaunch it and pick the rider: the trainer is still set up and reconnects with one tap."* A click on any part opens the issue. The issues come after the features, under the line "Issues".

Two more places say so. A worker card whose worker is on such an issue has the line "ISS-0364 waits on your check" under its second line, with the check on hover; its card in Now, in detail on the overview has the same line under the note's title. When the focus item is such an issue, the dashed next-worker card is main's and reads "Closes ISS-0364 once you have done its check". And a project card's health line says "2 checks for you" when two of that project's issues wait on your check; the IDs are on hover, and a click opens that project's overview.

An issue waits on your check when its frontmatter has a non-empty `check:` field and its status is not terminal. The field sits beside `question:` and holds one or two sentences: what to do, on what device, and what you should see. On 2026-11-11 your-trainer had 19 such issues and this repository none.

## Choices made

- **The check is the issue's own field, not an acceptance test.** your-trainer caps the checks its owner runs by hand at ten per release and platform (its ADR-0020), and every acceptance test joins its release ledger. A one-off check an issue owes would crowd that suite, so it lives on the issue.
- **Terminal is the cockpit's `COMPLETED_STATUSES`.** Fixed, closed, declined and the rest of the done and archived bands leave the list. A `deferred` issue is not terminal there, so one that keeps its `check:` is still listed.
- **Issues are not limited to active phases.** An issue's subject is the issue itself ([[ADR-0028-Work-Has-Three-Phases|ADR-0028]]), and no decision here says its check waits for a phase. A feature's tests still wait for its phase to be active.
- **It counts on no badge**, as for the feature rows ([[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests|REQ-0037]]). The section's own count includes the issues.
- **One rule in one place.** `owner_check.py` decides which issues wait on your check, and the overview, the worker cards, the next-worker card and the project cards all read it.
- **The next worker for such an issue is main.** Closing an issue is the agent's close-out step (`STATUSES.md`), and nothing else is left once you have done the check. The rule only applies when the focus names the issue and no task, because the focus task wins, as it already does for the reviewer rule.
- **The project count rides on cards that exist.** A project does not get a card for its checks alone; a check can wait for days, and a card for each would fill the panel. A new issue waiting on your check brings back a card you dismissed.

## Impact

- **Sidecar**: the new `owner_check.py`; `GET /api/cockpit/verification-owed` gains `issues`, and its `total` counts them.
- **Renderer**: `fillVerificationOwed` draws the issues after the features with `buildVerificationOwedIssue`.
- **Sidecar, worker cards**: `now_trail.enrich_workers` puts `check` on a worker's `on`; `next_worker` gains the issue rule (`_closes_issue`).
- **Sidecar, project card**: `GET /api/cockpit/project-row` gains `checks`, `{total, ids, text}`.
- **Shell**: `ipc/project-facts.ts` reads, keeps and saves `checks`; `project-health.ts` adds the `checks` part; `worker-cards.ts` and `now-detail.ts` carry `check`, and `workerCheckLine` words the card line.
- **Capability register**: `shell.overview.verification-owed`, `api.read.verification-owed`, `shell.agents.worker-cards`, `shell.pages.overview`, `api.read.state`, `api.read.next-worker`, `shell.projects.panel`, `shell.fleet.project-health` and `api.read.project-row` gain dated lines.

## Verification

- `tests/test_verification_owed.py`, 5 tests, 2 new: an issue with a check is listed in any phase or none, its check trimmed; a terminal issue, an empty check and a missing one are not; a corpus of issues alone is listed and counted; the route serves them and the obligation badge does not count an open issue's check. All five fail with `verification_owed.py` reverted.
- `desktop/tests/verification-owed.test.mjs`, 6 tests, 2 new: the issues follow the features under "Issues", IDs in the issue colour, with title and check, each part opening the issue; a section with only issues is drawn. Each new test failed under its own mutation (drawing nothing without features; a check that opens nothing), and all six fail with `renderer.ts` reverted.
- TASK-0809: `tests/test_worker_squares.py` gains a test that a worker on an issue waiting on your check carries it, and one on a fixed issue or an issue with no check does not; `tests/test_next_worker.py` gains two, for main closing such an issue and for no one with no check or a fixed issue. The first test of each file fails with `now_trail.py` and `next_worker.py` reverted. `desktop/tests/worker-cards.test.mjs` gains two (the card line and its hover; the dashed card's hover) and `desktop/tests/now-detail.test.mjs` one (the line under the title); with the renderer files reverted they fail, and with only `worker-cards.ts` mutated to drop `check` the two worker-card tests fail.
- TASK-0810: `tests/test_project_row.py` gains a test of the count (none, one, two, with terminal, empty and missing checks left out), and its route test now expects `checks`; both fail with `project_row.py` reverted. `desktop/tests/project-health.test.mjs` gains three (read and unknown, kept and saved; the part, its place and hover; the dismiss key and no card alone) and `desktop/tests/project-cards.test.mjs` one (the part sits at the left after tests and opens the overview). They fail with `project-facts.ts` and `project-health.ts` reverted, and the click test fails with only the `~overview` route removed.

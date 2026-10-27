---
type: "[[change]]"
id: CHG-20261027-The-Overviews-Centre-Opens-On-Now-In-Detail
title: "The overview's centre opens on Now, in detail, one card per worker with its feature's tasks as a checklist; the counters, the focus card, the phase section and the History tile leave"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]", "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "b4721f5"
pr: ""
impacts: ["desktop/src/renderer/now-detail.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/worker-cards.ts", "desktop/src/renderer/completed-work.ts", "desktop/src/renderer/index.html", "src/project_os_cockpit/now_trail.py"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overviews-Left-Pane-Lists-The-Active-Phases]]", "[[REQ-0022]]"]
---

# The overview's centre opens on Now, in detail

## Summary

The overview's centre now starts with what each worker is doing, as DES-0017's plate 1 draws it. There is one card per worker that is on a note:

- the head: the worker's dot and name, the note's ID in its type's colour, and "its feature's tasks · 3 of 6";
- the note's title, which opens the note;
- the tasks of the worker's feature as a checklist: one row per task with its square, ID and title. The worker's own item is ringed in its colour, as on its card in the right pane.

While a permission prompt is held for a worker, its item's row says "waiting for your permission" in red. When the worker is on the feature itself, so no row is its own, the title line says it instead. The cards sit side by side when two fit and stack in a narrow centre.

## What left the overview

- **The six lifetime counters** (Features, Tasks, Reqs, Tests, Issues, Risks). The counts are on the pages that list the notes.
- **The focus card.** Each worker's card names its own note.
- **The phase section.** The left pane's phase list ([[TASK-0709]]) lists the phases now.
- **The phase-less Now board.** A project with no phases shows the same Now, in detail.
- **The History tile**: the uncommitted files, the commits not pushed with the Push button, and the contribution grid. All three are on the History page (`~history`), unchanged. "Since the last push" ([[TASK-0713]]) brings the count and the Push button back to the overview.

[[REQ-0022]]'s criteria cite the focus band and the stat tiles as they were on the day they were checked. Those sections no longer exist.

## What stayed, and why

**The Since you looked digest stays at the top while the mark is behind.** FEAT-0168 open question 1 defaulted to removing it. But its Caught up button is the only thing that moves the "since you looked" mark, and the project cards' since-line reads that mark. No task in DES-0017's build takes the button over. Removing it would leave every since-line growing for good. The question is now Edwin's, with three options in FEAT-0168.

## Impact

- **The sidecar**: each worker's `on` on `/api/cockpit/state` also carries `title` and `rel`, the note's title and path.
- **Code removed**: 5 section builders, 15 helpers only they reached, and 44 CSS rules. Among the helpers is `phaseOpensByDefault` in `completed-work.ts`, the rule for which phases opened on first paint.
- **Tests retired or repointed**, because their subject is gone:
  - four stat-tile tests become `test_the_stat_tiles_are_gone_from_the_overview`;
  - three tests of the phase row (ISS-0101, ISS-0102, ISS-0103) and the open-by-default truth table go;
  - the DES-0004 header test and the phase ID test now check the left pane's phase list;
  - the History tile test asserts it is gone and the History page still draws the commits;
  - TST-0054, the stat-tile acceptance check, is `retired`, and TST-0022's register entry says why.
- **Capability register**: the `shell.pages.overview` row is rewritten, with a log line.

## Verification

- **Tests:** desktop 292 passed; pytest 2392 passed, 17 skipped (TST-0054 is now skipped as retired).
  - `desktop/tests/now-detail.test.mjs`, 7 tests, runs the built `now-detail.js`, `worker-cards.js` and `buildNowDetail` against a fake DOM. It covers one card per worker on a note, the head, title and checklist, the ring, the held prompt on the row or the title, the sections gone, the stacking, the redraw, and the card's title.
  - `tests/test_worker_squares.py` gains "on names the note's title and path".
- **Mutations:** 20 mutations each failed a test. Among them: a finished agent's card, the ring on no row, the held text on every row or never on the title, the count, a redraw on the clock, the old sections back, the digest gone, an untyped ID, dead clicks, a grid that never stacks, and the sidecar without the title.
- **Screenshot:** a mock section against the built stylesheet matched plate 1's cards.

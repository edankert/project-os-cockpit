---
type: "[[task]]"
id: TASK-0737
aliases: ["TASK-0737"]
title: "The project card has one job per line, and each part of it opens its own page"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin, 2026-10-27: \"Can you review the project cards and suggest how to better space / organise the different items on the card. (btw what is the blue dot for?)\""
  - "Edwin, 2026-10-27, after the proposal: \"Can you also make sure that if selecting any of the bits of information that this takes to the correct page or view?\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0735-Projects-Are-Ordered-By-Their-Last-Change-Not-By-Being-Opened]]"]
tests: []
---

# The project card has one job per line, and each part opens its page

Edwin asked for a review of the project cards' spacing and order. Drawn at the panel's real width (239 px), the cards had these problems:

- The dot left of the name meant five things: the session's state, a record card (teal), unpushed work (red), and more. A blue dot after the name was a worker's colour, so blue meant two things on one card.
- The words cut off by the ellipsis were the ones to act on: "2 need you" became "2 nee…", and "last seen 25 min ago" became "last see…".
- "no agent yet" took a whole line, and a busy session's line showed raw command text.
- The health line wrapped unpredictably, so a card was three to six lines tall.
- "112 commits not pushed" was the same red as a failed CI run.
- The ✕ column took 24 px of the 239 on every card, all the time.
- Cards and lines were 1 px apart.

Edwin then asked that clicking any part of the card goes to the page for that part.

## The card after this

1. **The project:** the state dot, the name and the cost. The dot shows only the session's state (working, waiting, needs you, finished, error) and is empty with no live session. The ✕ shows on hover, over the cost.
2. **The workers:** each worker on a line of its own, its dot beside a few words about what it is doing, such as "main editing renderer.ts". A command is "running a command", with the command on hover. A remembered session adds a line saying when it was seen. With no workers, the session's state line shows only when the session is live. (The proposal put all workers on one line; at 239 px that cut both short.)
3. **The health:** CI and tests on the left, git on the right. A failed CI run reads "✕ CI · 2 d", with the job names on hover. Git reads "3 not committed" and "112 not pushed", the verb still from the remote kind. When the two do not fit on one line, git moves under, whole; nothing is cut. Only a failure is red, and "not pushed" is now amber like "not committed".
4. **Since you looked:** what needs you first, then the status changes, then since when.

## Where each part goes

- The card itself: as before (the overview, the terminal for a waiting session, History for a publish card).
- main: the terminal, with main selected in the right pane.
- An agent: the overview, with that agent's card selected, so the right pane shows its note.
- The cost: the session's page (`~session/<id>`), which shows its cost.
- CI and tests: the Tests page, which shows the latest test run and CI run.
- Not committed, not pushed: History, which shows both and the push.
- The since-line: History, as before.
- "restart to update" has no page: it says on hover to restart the cockpit.

## Definition of Done

- [x] The four lines as above; spacing of 3 px between lines and 4 px between cards. *Evidence:* `buildAttentionRow` in `renderer.ts`, `projectHealth` in `project-health.ts`, a `brief` per worker in `worker-cards.ts`; `renderer.css` spaces lines 3 px and cards 4 px.
- [x] The left dot shows only a live session's state. *Evidence:* the dot is transparent with no live session; the record (teal) and publish (red) dot colours are gone; waiting and needs-you colour it on any card.
- [x] Nothing a person acts on is cut at 239 px in the harness, with five realistic cards. *Evidence:* live harness at 239 px, five cards: only the end of the since-line ("since 1d ago") is cut; the workers, CI, tests and git read whole. Before and after pictures in the session scratchpad.
- [x] Each part opens the page above; a test per target. *Evidence:* `cardPart` opens the project, then the page; `applyWorkerPick` selects an agent once its project's cards arrive. Live harness: CI and tests gave the Tests page, git and the since-line History, the cost the session's page, the planner the overview with its note selected, main the terminal.
- [x] Tests: the card's lines, the short wording, the targets; mutations each fail a test. *Evidence:* `project-cards.test.mjs` (the lines, each target, restart and a cost without a session, the since-line's order), `project-health.test.mjs` (the short words, CI's age, the workers' fields), `worker-cards.test.mjs` (the pick). 25 mutations each fail a test. Desktop 351 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261027-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page]].

---
type: "[[change]]"
id: CHG-20261029-J-An-Overview-Row-Opens-In-The-Bar-And-A-Sitting-Steps-Through-The-Queue
title: "Clicking a row on the overview puts its card in the bar, answering it returns to the list with the next row selected, and a sitting steps through every row with the side panes hidden"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]", "[[TASK-0780-An-Overview-Row-Opens-In-The-Bar-And-Answering-Returns-To-The-List]]", "[[TASK-0781-A-Sitting-Steps-Through-The-Queue-With-The-Side-Panes-Hidden]]"]
commit: "87ad359"
pr: ""
impacts: ["src/project_os_cockpit/card_rows.py", "src/project_os_cockpit/card_triage.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/overview-queue.ts", "desktop/src/renderer/phase-list.ts", "desktop/src/renderer/answer-bar.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html", "tests/test_card_rows.py", "tests/test_cards.py", "tests/test_remote_peer_refusal.py", "desktop/tests/overview-queue.test.mjs", "desktop/tests/sitting.test.mjs", "desktop/tests/queue-harness.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]", "[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
---

# An overview row opens in the bar, and a sitting steps through the queue

**What Edwin sees.** Clicking a row under a phase on the overview's left pane opens the row's note, as before, and now also puts the row's card in the bar above the terminal. The bar's first line reads "← From the overview · answering brings you back · Esc goes back without answering". Answering returns him to the overview: the answered row is gone, the next row is selected, and the bar says what was sent, such as "Done: ISS-0131, Defer." Esc returns without answering, with the row still there and selected. Later also returns, keeps the row, and selects the one after it. Back on the list, Enter in the bar opens the selected row.

**What stays put.** An agent's card that arrives while Edwin reads a note keeps him there, as before. So does a permission prompt, whether answered in the bar or in its project card. A card that arrives after an answer brought him back does not take him off the overview.

**A sitting.** "Sit through all N", under the overview's rows or in the quiet bar (key `s`), hides the left and right panes and steps through the open project's queue one item at a time. Agents' own cards come first, then every counted row in the order the left pane draws them. The bar's first line reads "Sitting · 2 of 5" with "Esc ends the sitting · a blocking prompt still reaches you". Esc ends it, and so does the last answer; the panes return and the bar says how many were decided. During a sitting, a permission prompt from any project comes to the bar, naming its project, because the Projects panel is hidden; it is answered to that project's sidecar.

**Triage in the bar.** An issue at `triage` becomes a `triage` card whose options are the moves the server allows: "Accept as critical", "Accept as high", "Accept as medium", "Accept as low", "Defer" and "Decline". Answering one makes that move through `stamp_transition`, as the status row does, with a Decision record line naming the move. Only an answer from the cockpit window may make it; any other is refused and the card stays open. Change and Reply move nothing.

**The sidecar.** `POST /api/cockpit/cards/row` with `{id}` returns the card for an overview row and files it, so the bar answers it like any other card. A requirement, ADR, decision, design or feature becomes an `accept` card, a test a `checks` card, and an issue a `triage` card. A live card's own ID returns that card. A row no kind answers (a standing document, a release gate, an agent request in the review ledger) gets a card that is not filed: it opens the row's page and offers Later only. The route is loopback-only, like every other card route.

**The word "sitting".** TASK-0639 retired "sitting" from the cockpit's code: it was the release test's old name for a section (project-os-dev ADR-0050). DES-0018 uses the word for something else, and Edwin accepted it. So the code calls this a pass (`queueStartPass`, `.app.queue-pass`), and only the four lines Edwin reads say "sitting". `tests/test_release_test_names.py` allows those four by name.

**Not yet.** The `accept` and `checks` kinds have no module until FEAT-0174's `card_item.py` and FEAT-0175's `card_checks.py` land. Until then an Accept on a requirement or design is written into its note as a Decision record line, and its status does not change. The row still leaves the list in this window; it returns after a restart while the sidecar still lists it. Edwin has not walked TST-0112, and the bar's new lines have not been seen in a running window.

**Tests.** `tests/test_card_rows.py` (16): each kind of row this repository's overview lists today, plus a feature, an agent request and the triage moves on a small workspace. `desktop/tests/overview-queue.test.mjs` (10) and `desktop/tests/sitting.test.mjs` (7) run the bar's and the queue's code from the built `renderer.js`, with a fake sidecar. 23 mutations each fail a test.

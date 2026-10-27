---
type: "[[task]]"
id: TASK-0734
aliases: ["TASK-0734"]
title: "The next worker's dashed card selects like the other cards, showing its note in the context, instead of opening the note as the page"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27: 'I can still not click on the main worker again after clicking on / selecting the independent reviewer'"
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card]]", "[[TASK-0733-A-Click-On-A-Worker-Card-Is-Not-Lost-To-A-Redraw]]", "[[TASK-0723-A-Selected-Card-Shows-It-Is-Selected-While-Its-Prompt-Is-Held]]"]
tests: []
---

# The next worker's card selects like the others

After the TASK-0733 restart, Edwin still could not select main again after selecting the independent reviewer. The project's sidecar showed why: its session had no agents. The "independent-reviewer" card was the dashed card for the worker that comes next (TASK-0707), the reviewer that reviews FEAT-0167 once TST-0103 has been run.

That card did something different from every other card. A worker card, clicked, selects the worker and shows its note in the context. The dashed card, clicked, opened its note (FEAT-0167) as the page in the centre (`navigateTo`). With a note open as the page, the context shows that note, and no worker card is selectable (TASK-0703's rule). So main could not be selected until Edwin left the page. Nothing in TASK-0707 or DES-0017 asked for the dashed card to open its note.

This is most likely what TASK-0723 ("unable to select the main worker when it was in waiting for you mode") was about too: the dashed card appears while main waits for you. TASK-0733's lost-click fix was a real defect but not this one.

## Definition of Done

- [x] Clicking the dashed card selects it: the context shows its note and says whose it is, the centre stays where it is, and the card shows the selection ring. *Evidence:* `buildNextWorkerCard` calls `selectWorkerCard` instead of `navigateTo`, and takes the selection ring when selected. Live harness, real mouse input: the page stayed `~overview` and the dashed card took the ring.
- [x] Clicking main, or any other card, after that selects that card. *Evidence:* the same run: dashed card, main, dashed card, main, each selected in turn.
- [x] The selection follows the dashed card across redraws while it is there, and falls back to main when it goes. *Evidence:* `drawWorkerCards` looks a `next` selection up in the dashed card, read before the follow-up; when the card goes, the selection falls back to main.
- [x] Where a note is open as the page, the dashed card is not selectable, like the other cards. *Evidence:* the card is selectable only when `selectable` (no note open) and it has a note.
- [x] Tests: renderer tests for the click, the ring and the fallback; the live harness's real-mouse run selects the dashed card and then main; mutations fail them. *Evidence:* `worker-cards.test.mjs`: two new tests (the click selects and does not navigate, the ring, not selectable on a note page; the selection follows the card and main is selected after it), and the dashed-card tests updated; 6 mutations each fail one. Desktop 342 passed. Register: dated line on `shell.agents.worker-cards`; [[CHG-20261027-The-Next-Worker-Card-Selects-Like-The-Others]].

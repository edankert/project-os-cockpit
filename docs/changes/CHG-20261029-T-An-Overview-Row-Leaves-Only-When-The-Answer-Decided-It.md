---
type: "[[change]]"
id: CHG-20261029-T-An-Overview-Row-Leaves-Only-When-The-Answer-Decided-It
title: "An overview row leaves the list only when the answer decided it, a badge's Needs you list opens items in the bar too, and a row's card left unanswered is withdrawn"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0791-The-Reviews-Findings-Are-Fixed]]"]
commit: "6154c5d"
pr: ""
impacts: ["desktop/src/renderer/overview-queue.ts", "desktop/src/renderer/phase-list.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "src/project_os_cockpit/card_rows.py", "src/project_os_cockpit/card_triage.py", "src/project_os_cockpit/cards.py", "src/project_os_cockpit/server.py"]
platforms: []
issues: []
features: ["[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# An overview row leaves the list only when the answer decided it

## Summary

After Edwin answers an item opened from the overview, its row now leaves the list only if the answer decided it. The window asks the sidecar for the overview again after the answer. If the item is still listed, the row stays and the bar says "Recorded: FEAT-0021, Accept. It still waits on you." Before, the row was hidden whatever the answer did, so accepting a feature at review, which only records a verdict, looked as if it had settled the feature.

These are the fixes for the round-one review of FEAT-0177. Each is something Edwin or Deck can notice:

1. **Answering a row in one project no longer hides a row in another.** Fleet repos share IDs; answering DES-0017 in one project used to hide every other project's DES-0017 and drop it from "Sit through all N". The window now keeps the answered rows per project. The next overview payload fetched after an answer settles it, so a row the sidecar still lists comes back.
2. **A badge's Needs you list opens items in the bar.** The badge on a view's button opens that view, whose left pane starts with a Needs you list of the rows the badge counts. Clicking one of those rows now puts its card in the bar, the bar's first line says "From Needs you on Issues", and answering returns to that page with the next row selected. The quiet bar's count buttons, such as "Approve 3", do the same and name the button. A project card opens nothing that waits on Edwin, so it is unchanged.
3. **A row's card that Edwin leaves without answering is withdrawn.** Esc, Later, opening another row and starting a sitting each close the row's card through the new route `POST /api/cockpit/cards/row/withdraw`. Nothing is written into the note. Before, the card stayed open in `.cockpit/cards.json`, and `GET /api/cockpit/cards`, which Deck reads, kept serving it.
4. **A row card's answer is never typed into a Claude session.** The card had no session, so its answer waited, and the next session started in the project was given it as "an earlier session's card". `CardStore.deliveries` now leaves out cards the overview asked for.
5. **Later and an answer step through the counted rows only.** A row resting under a planned phase is not owed yet, and "Sit through all N" does not count it; Later used to select one.
6. **A triage answer with an option out of range is refused with a message** instead of an `IndexError`.

## Risk scan

One new route, `POST /api/cockpit/cards/row/withdraw`, guarded like every write route (loopback only). It closes only a card the overview asked for and writes nothing into a note. No dependency, setting, path or long-running step is added. The window makes one more overview request after each answer to a row.

## Verification

- Desktop suite: 469 passed, none failing. The two queue files gained 12 tests; `top-bar`, `phase-list` and `sitting` contexts now declare the project they draw.
- Python: `tests/test_card_rows.py` 24 passed (9 new); all `tests/test_card*.py` 149 passed. The full Python suite was not run.
- Each fix was broken on purpose and a test failed, 12 mutations in all: the per-project key, the settling payload, the "recorded" check, the list's name, the count button's route, the window's withdraw, withdrawing before the next row's card is asked for, the counted-rows step, the route's withdraw, the asker check, the triage range check, and the delivery filter. The script is `f177-mutate.py` in the session's scratchpad.
- TST-0112 is not walked; its Verification section maps each acceptance line to these tests.

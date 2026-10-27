---
type: "[[change]]"
id: CHG-20261027-The-Next-Worker-Card-Selects-Like-The-Others
title: "The next worker's dashed card selects like the other cards, showing its note in the context, instead of opening the note as the page"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0734-The-Next-Worker-Card-Selects-Like-The-Others]]"]
commit: "0a1d64f"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/worker-cards.ts"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-A-Click-On-A-Worker-Card-Is-Not-Lost-To-A-Redraw]]", "[[CHG-20261027-A-Selected-Card-Shows-It-Is-Selected-While-Its-Prompt-Is-Held]]"]
---

# The next worker's card selects like the others

## Summary

Clicking the dashed card for the worker that comes next now selects it, like any other worker card: its note shows in the context above, and the page in the centre stays where it is. Clicking main afterwards selects main again. Edwin reported twice that he could not select main after selecting the independent reviewer.

The "independent reviewer" he clicked was not a running agent. It was the dashed card for the reviewer that comes next, which reviews FEAT-0167 once TST-0103 has been run. That card was the only one whose click did something different: it opened its note as the page. With a note open as the page, the context shows that note, and no worker card can be selected, main included, until you leave the page.

Earlier fixes for the same report found real defects but missed this one. TASK-0723 made a held card's selection ring visible. TASK-0733 stopped clicks being lost when the cards are redrawn mid-click.

## Risk scan

None applies: no dependency, file, variable, contract or runtime change.

## Verification

- `desktop/tests/worker-cards.test.mjs`: the dashed card's click selects it and opens nothing, it shows the ring when selected, it is not selectable on a note page, the selection follows it across redraws, and main is selected after it. 6 mutations each fail a test.
- Live harness, real mouse input, with the sidecar serving the same next worker Edwin saw: dashed card, main, dashed card, main, each selected in turn, the page staying on the overview.
- Desktop 342 passed.

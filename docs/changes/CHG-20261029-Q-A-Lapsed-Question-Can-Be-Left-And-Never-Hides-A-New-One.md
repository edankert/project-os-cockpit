---
type: "[[change]]"
id: CHG-20261029-Q-A-Lapsed-Question-Can-Be-Left-And-Never-Hides-A-New-One
title: "The bar's lapsed cards have a way back and never hide a new question, a lapse message reads right to any session, and a failed lapse is logged once"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0788-The-Reviews-Findings-On-The-Question-Lapse-Are-Fixed]]"]
commit: "cf3b0d0"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/answer-bar.ts", "src/project_os_cockpit/card_lapse.py", "src/project_os_cockpit/cards.py", "src/project_os_cockpit/server.py", "src/project_os_cockpit/cli.py"]
platforms: []
issues: []
features: ["[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261029-K-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
---

# A lapsed question can be left, and never hides a new one

**What Edwin sees.** Opening the cards that lapsed into the agent's assumption used to be a trap. Nothing took him back, and a question asked meanwhile stayed hidden. Now a lapsed card has a Back button, Esc does the same, and switching project leaves the lapsed cards too. A new open question is shown at once. While any card is on screen, the bar also says how many more lapsed.

**What the agent sees.**
- The message that a card lapsed no longer says "your card" or "the assumption you stated", so it reads right to a later session. A later session still hears first that an earlier session filed the card. Neither message carries the agent's own words.
- When Edwin overturns a lapse, the prompt says his answer replaces the assumption the card lapsed into.
- `cockpit ask --help` says that a question asking for a destructive act or for Edwin's judgment must use `--destructive` or `--reserved`. The cockpit does not read the question, so an unmarked one lapses.

**What changed underneath.**
- If the note cannot be written, the card goes back to waiting only if Edwin has not answered it meanwhile (`CardStore.revert_lapse`). The failure is kept on the card as `lapse_error` and logged once, not every minute.
- The lapse timer starts once per running server and stops with it. Before, every handler built started one that never stopped.

Findings 1 to 11 of the round-one review of FEAT-0178, in the feature note's Review section.

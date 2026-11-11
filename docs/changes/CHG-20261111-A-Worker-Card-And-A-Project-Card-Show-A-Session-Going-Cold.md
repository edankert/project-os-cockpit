---
type: "[[change]]"
id: CHG-20261111-A-Worker-Card-And-A-Project-Card-Show-A-Session-Going-Cold
title: "A worker card says cold, and a project card's amber dot stops pulsing, once a session's cache passes the hour"
status: merged
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source: ["[[TASK-0813-A-Worker-Cards-Cold-Word-Follows-The-Clock]]", "[[TASK-0814-A-Project-Cards-Dot-Stops-Pulsing-When-Its-Session-Goes-Cold]]"]
commit: ""
pr: ""
impacts: ["desktop/src/renderer/cache-temperature.ts", "desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited]]", "[[CHG-20261028-A-Cards-Dot-Pulses-While-Its-Session-Waits-For-You]]"]
---

# A worker card and a project card show a session going cold

## Summary

A session that sits idle for an hour now shows as cold without anything else happening. The main worker card in the right pane says "cold · ~$2.05", and the project card's amber dot stops pulsing. Before this change both could keep saying "warm" for hours. Edwin found it on Your Trainer, whose session had taken no turn for four hours while its cards still looked warm.

The sidecar was right throughout: at 21:12 UTC it reported the session cold, 14,287 seconds after its last turn. The renderer was wrong in two places.

- **The worker card drew the word the sidecar chose when it was asked.** The renderer asks again only when something happens, such as a hook event, a changed file or opening the project. An idle session makes nothing happen, so the reading taken a minute after the last turn said "warm" until something else did. Now each redraw of the cards re-ages that reading against the clock with the sidecar's own rule (`cacheAt`, the renderer's copy of `session_cache._with_age`). The word becomes "cooling" at 45 minutes and "cold" at the hour, and a model-switch notice lasts 15 minutes.
- **The 30-second ticker never stopped a card's pulse.** It repainted the projects panel only when a rail icon or the list of cards should change. Since TASK-0743, a waiting session keeps its card at any age, so going cold changed neither, and the card kept its `agent-warm` class. Now the ticker also compares each card's `agent-warm` class with its session's age, through the same function the card is built with (`cardWarm`).

## Choices made

- **The renderer re-ages the reading, rather than fetching it again on a timer.** Fetching every 30 seconds per open project would cost a transcript read each time for a word the reading already holds the inputs for. Re-ageing can only make a reading older. A newer turn always comes with a hook event, which fetches a new reading.
- **No new signal on the project card.** Cold is still "the amber dot is steady", as TASK-0745 chose. This change makes the existing signal arrive; it does not change what it looks like.

## Impact

- **Renderer**: `cache-temperature.ts` gains `cacheAt` and `cardWarm`. `buildWorkerCard` draws its badge from `cacheAt(card.cache, Date.now())`; `buildAttentionRow` and `tickTemperatures` use `cardWarm`.
- **Capability register**: `shell.agents.worker-cards` and `shell.projects.panel` gain dated lines.
- **Running app**: the cockpit window picks this up after a reload or restart; the sidecars need no restart.

## Verification

- `cache-temperature.test.mjs` crosses each boundary with an injected clock: warm to cooling at 45 minutes, cooling to cold at the hour, the switch notice at 15 minutes, and a reading it cannot age left as read. `cardWarm` is checked at the hour, decayed and unset.
- `project-cards.test.mjs` runs the built `tickTemperatures`: a card waiting two hours and still marked warm is repainted, and a card that is already right is not. `buildAttentionRow` now runs with the real `cardWarm`.
- `worker-cards.test.mjs` checks that `buildWorkerCard` re-ages the reading before drawing it.
- Seven mutations, each a test failure: the ticker ignoring the pulse, the card drawing the reading as read, the cold boundary doubled, the cooling boundary moved, `cardWarm` ignoring decay, the switch notice made four times longer, and the card row ignoring cold.
- Desktop suite: 525 passed.

---
type: "[[task]]"
id: TASK-0813
aliases: ["TASK-0813"]
title: "A worker card says cold once its session's cache passes the hour, without waiting for a new reading"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Edwin, 2026-11-11: \"can you check the your-trainer projects and workers, it is impossible to see if the context are cold or not at the moment, this used to work.\""
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0814-A-Project-Cards-Dot-Stops-Pulsing-When-Its-Session-Goes-Cold]]"]
tests: []
---

# A worker card says cold once its session's cache passes the hour

The main worker card in the right pane never said "cold" for Your Trainer, although its session had not taken a turn for four hours. The sidecar's reading was right: `/api/cockpit/state` on port 8772 said `"state": "cold"`, age 14,287 s, at 21:12 UTC.

The card was wrong because it draws the cache word from the last reading the renderer fetched, and that reading carries the word the sidecar computed at the time. The renderer fetches a new reading only when something happens: a hook event, a changed file, a delivery, opening the project. A session that sits idle produces none of those. So the reading fetched at 17:14, one minute after the last turn, said "warm", and the card kept drawing "warm" (which shows no word) for as long as nothing else happened.

The worker clock already redraws the cards every few seconds. Now each redraw re-ages the reading first, with the sidecar's own rule (`session_cache._with_age`): warm under 45 minutes since the last turn, cooling from 45 to 60, cold from 60, and a model-switch notice only in its first 15 minutes. The word, its colour and the minutes left while cooling all follow the clock.

## Definition of Done

- [x] `cacheAt(cache, nowMs)` in `cache-temperature.ts` re-derives the age, the state, the cooling minutes left and the switch notice from `last_turn_at`, as `_with_age` does. *Evidence:* `cacheAt` in `cache-temperature.ts`, with `MODEL_SWITCH_NOTICE_S` matching `MODEL_SWITCH_NOTICE_SECONDS`.
- [x] `buildWorkerCard` draws the badge from `cacheAt(card.cache, Date.now())`, so the worker clock's redraw changes the word. *Evidence:* `buildWorkerCard` calls `cacheBadge(cacheAt(card.cache, Date.now()))`; `drawWorkerCards` runs on `WORKER_CLOCK_MS` while a session is live.
- [x] Tests cover warm, cooling and cold at their boundaries, an unreadable `last_turn_at` (left as read), the switch notice expiring, and that the card's badge uses the re-aged reading. A mutation fails a test. *Evidence:* `cache-temperature.test.mjs` "cacheAt: …" (four tests) and `worker-cards.test.mjs` "the cache word is re-aged to now before it is drawn". Four mutations (card drawing the reading as read, cold boundary doubled, cooling boundary moved, switch notice four times longer) each fail a test. Desktop 525 passed.
- [x] The register has a dated line on `shell.agents.worker-cards`, and a change note is written. *Evidence:* dated line on `shell.agents.worker-cards`; [[CHG-20261111-A-Worker-Card-And-A-Project-Card-Show-A-Session-Going-Cold]].

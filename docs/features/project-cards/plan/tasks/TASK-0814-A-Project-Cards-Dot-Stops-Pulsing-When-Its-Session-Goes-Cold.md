---
type: "[[task]]"
id: TASK-0814
aliases: ["TASK-0814"]
title: "A project card's amber dot stops pulsing when its session goes cold, without waiting for another repaint"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Edwin, 2026-11-11: \"can you check the your-trainer projects and workers, it is impossible to see if the context are cold or not at the moment, this used to work.\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0813-A-Worker-Cards-Cold-Word-Follows-The-Clock]]", "[[TASK-0743-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited]]", "[[TASK-0745-A-Cards-Dot-Pulses-While-Its-Session-Waits-For-You]]"]
tests: []
---

# A project card's amber dot stops pulsing when its session goes cold

On a project card, an amber dot pulses while its session is warm and is steady once it is cold (TASK-0745). That pulse is the only thing on the card that says whether the session is cold.

Going cold is a change with no event behind it, so a 30-second ticker (`tickTemperatures`) looks for it. The ticker repaints the panel when a rail icon should change, or when the list of cards should change. Before TASK-0743, a session going cold also lost its card's amber, which made the change hard to miss. Since TASK-0743 a waiting session keeps its card and its amber at any age. So the list stays the same at the hour, the ticker sees no change, and the card keeps its `agent-warm` class, and its pulse, until something else repaints the panel.

Now the ticker also compares each card's `agent-warm` class with what `buildAttentionRow` would give it, and repaints when one differs. The decision moves into `cache-temperature.ts` as `cardWarm`, so `buildAttentionRow` and the ticker ask the same tested function.

## Definition of Done

- [x] `cardWarm(state, nowMs)` in `cache-temperature.ts` is true for a state that is set, not decayed, and not cold; `buildAttentionRow` uses it for `agent-warm`. *Evidence:* `cardWarm` in `cache-temperature.ts`; `buildAttentionRow` sets `const live = cardWarm(liveState, Date.now())`.
- [x] `tickTemperatures` repaints the panel when any card's `agent-warm` class differs from `cardWarm` for its project. *Evidence:* `pulseStale` in `tickTemperatures`.
- [x] Tests cover `cardWarm` at the hour, for a decayed state and with no state, and assert that the ticker reads it. A mutation fails a test. *Evidence:* `cache-temperature.test.mjs` "cardWarm: …"; `project-cards.test.mjs` "the 30-second tick repaints a card whose warm pulse no longer matches its session" runs the built ticker. Three mutations (ticker ignoring the pulse, `cardWarm` ignoring decay, the card row ignoring cold) each fail a test. Desktop 525 passed.
- [x] The register has a dated line on `shell.projects.panel`, and a change note is written. *Evidence:* dated line on `shell.projects.panel`; [[CHG-20261111-A-Worker-Card-And-A-Project-Card-Show-A-Session-Going-Cold]].

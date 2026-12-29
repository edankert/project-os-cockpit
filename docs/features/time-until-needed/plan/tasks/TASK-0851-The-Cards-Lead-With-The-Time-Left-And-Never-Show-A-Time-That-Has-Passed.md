---
type: "[[task]]"
id: TASK-0851
aliases: ["TASK-0851"]
title: "The cards lead with the time left, and never show a time that has already passed"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: 'build the three fixes, new wording and the free-for line'"]
parent: "[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"
effort: "M"
due: ""
depends: ["[[TASK-0850-A-Running-Helper-Does-Not-Make-The-Cockpit-Say-You-Are-Needed]]"]
blocks: []
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
tests: ["[[TST-0127-Both-Cards-Follow-The-Same-Rules-For-The-Estimate]]", "[[TST-0126-The-Sidecar-Serves-Only-An-Estimate-It-Can-Trust]]"]
---

# The cards lead with the time left

Edwin wants to know how long he can work on something else. The cards give a clock time, so he has to subtract. They also keep saying "back ~14:40" at 15:05 when the range runs to 15:10, and a time on another day looks like one today.

> [!quote] Edwin, 2026-12-29, after the review of FEAT-0189
> build the three fixes, new wording and the free-for line

## The words

| Situation | Main's worker card | Project card |
|---|---|---|
| On track | `~25 min · 14:40 (14:25–15:10)` | `~25 min` |
| Past the expected time, still in the range | `Any moment, by 15:10` | `any moment` |
| Past the range | `12 min over, was 14:40` | `12 min over` |
| The expected time moved by 5 minutes or more since the first one | adds `· moved 15 min later` or `· moved 15 min sooner` | not shown |
| At work for 5 minutes or more with no open estimate | `Working for 12 min, no time given` | `for 12 min` |

- Main's card needs a word that says what the time is. "Needs you in ~25 min · 14:40 (14:25–15:10)" is the reading to build; the project card's hover says the same in full.
- "12 min over" counts from the expected time, which the words name, and shows only once the range has passed.
- An hour or more reads `~1 h 20 min`. Within an hour, round to 5 minutes above 10 and to the minute below, so the text does not tick all the time.
- A clock time on another day names the day: `Wed 02:10`.
- "At work" is a busy session, or one with a helper running (TASK-0850). It counts from the prompt that started the turn, and applies to Codex too.
- "When a time shows" in FEAT-0189 still decides whether a time shows at all.

## Definition of Done

- [x] Both cards show the words above, from the one function they share.
- [x] The sidecar serves what "moved" needs: the first expected time (the file's `first` key, else none). A file without it shows no move.
- [x] An estimate whose times are out of order (earliest, back, latest) is treated as none.
- [x] The hover keeps what may need Edwin sooner and when the time was last revised.
- [x] The cards redraw as the time left changes, without redrawing when the words did not change. The order of the projects and a dismissed card stay as they are (the existing tests).
- [x] The project card keeps one line per worker at 239 px, and the time is never the part that is cut.
- [x] DES-0017, FEAT-0189's table and acceptance lines, TST-0125 and the register row `shell.agents.return-time` say the new words.
- [x] Tests for every row of the table, for the day name and for the rounding.


## Outcome

Built 2026-12-29: `returnNotice` in `renderer/worker-cards.ts` words both cards, and the sidecar serves `first`. "12 min over" counts from the expected time, and minutes over and minutes worked are exact. The time left is rounded the same way above an hour. Evidence: `desktop/tests/return-estimate.test.mjs` and `tests/test_estimates.py`. The project card's time keeps the existing `.ws-card-back` rule (never shrinks, never wraps), and the new words are no longer than the old ones.

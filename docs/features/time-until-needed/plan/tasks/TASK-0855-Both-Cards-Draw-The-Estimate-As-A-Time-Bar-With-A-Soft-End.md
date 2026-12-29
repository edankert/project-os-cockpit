---
type: "[[task]]"
id: TASK-0855
aliases: ["TASK-0855"]
title: "Both cards draw the estimate as a time bar with a soft end"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: 'build the time bar with a soft end and the reminder'"]
parent: "[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"
effort: "M"
due: ""
depends: ["[[TASK-0851-The-Cards-Lead-With-The-Time-Left-And-Never-Show-A-Time-That-Has-Passed]]"]
blocks: []
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]", "[[project-os-dev#TASK-0245-The-Agent-Is-Reminded-To-Revise-Its-Estimate-When-A-Task-Finishes]]"]
tests: ["[[TST-0126-The-Sidecar-Serves-Only-An-Estimate-It-Can-Trust]]", "[[TST-0127-Both-Cards-Follow-The-Same-Rules-For-The-Estimate]]"]
---

# Both cards draw the estimate as a time bar with a soft end

The cards say in words when Edwin is needed again. He wants to see it as a bar too, one that moves while the job runs.

> [!quote] Edwin, 2026-12-29, asking for options
> I think this time left/duration/elapsed info should besides having actual numbers be represented by a progress bar which gets updated throughout the process. Can you review this and suggest the options we have and suggest then how to implement this in the cockpit?

> [!quote] Edwin, 2026-12-29, choosing
> build the time bar with a soft end and the reminder

The choice is option 1 on the page `docs/designs/DES-0017-progress-bar-options.html`, where a job can be played through all five options. The reminder is project-os-dev TASK-0245, in the template.

## The bar

| Part | Where it runs | How it looks |
|---|---|---|
| Time gone | from the start of the job to now | the worker's colour |
| Soft end | from the earliest to the latest time | striped, in the same colour |
| Best guess | at the expected time | a thin mark, on the worker card only |
| Over the range | from the latest time to now | amber |

- The full width runs from the start of the job to the latest time. Once that has passed, it runs from the start to now, so the amber part grows.
- When the agent moves its estimate later, the time gone takes a smaller share and the bar steps back. The words say "moved 15 min later".
- **Main's worker card:** a full-width bar, 6 px high, directly under the time line.
- **The project card:** a bar of 44 by 4 px on main's line, just before the time left. The soft end is a plain lighter tint and there is no mark, because stripes are unreadable at that size. The card keeps its height.

## Definition of Done

- [x] The sidecar serves the job's start time (the file's `started`). A missing or damaged one, or one later than the earliest time, is served as `null` and does not hide the words.
- [x] One pure function works out the bar for both cards, from the same estimate as the words. It gives no bar when there is no usable start time.
- [x] A bar shows only where a time from an estimate shows ("When a time shows" in FEAT-0189). "Working for 12 min, no time given" has no bar, and neither has an older sidecar without a start time.
- [x] The bar moves at least every 30 seconds, on the open project's cards and on every other project's card. When the estimate changes, it changes together with the words: at once for the open project, and at the shell's next reading for another one. It moves in place: a card is not rebuilt only because the bar moved, so hover, focus and scroll stay.
- [x] A bar that moves does not change the order of the projects and does not bring back a dismissed card.
- [x] At a panel width of 239 px the project card keeps one line per worker. The activity text is cut first, never the bar or the time.
- [x] The bar's text for a screen reader is the same as the words, its hover too. With reduced motion it does not animate. Colours come from existing tokens and work in both themes.
- [x] DES-0017, FEAT-0189's table and acceptance lines, TST-0125 and the register row `shell.agents.return-time` describe the bar. DES-0017 links the options page.
- [x] Tests cover: on track, inside the soft end, past the range, moved later, no start time, a finished estimate, a held permission prompt, no estimate, moving in place, and the order and dismissal rules.

## Outcome

Both cards now draw the estimate as a bar, built and tested on 2026-12-29. The change note is [[CHG-20261229-Both-Cards-Draw-The-Estimate-As-A-Time-Bar]]. Nobody has seen it in a running window; the built code and CSS were rendered in a headless browser.

Evidence: desktop suite 600 passed and 0 failed; `tests/test_estimates.py` 44 passed. At a 239 px panel each project-card line stayed 17 px high, with the activity text cut and the bar and time whole, in light and dark.

Choices made:

- Inside the soft end the time gone is drawn over the stripes, so what stays striped is still to come.
- No bar when the latest time is not after the start. A clock before the start counts as nothing gone.
- The bar is hidden from screen readers, because the words beside it are read out and a progress bar role would say them twice. Its hover text is the same as the words'.
- The bar has no transition, so there is nothing for reduced motion to switch off.
- The open project's worker cards were already rebuilt every 30 seconds by the worker clock, and still are. The bar adds no rebuild of its own, but hover and focus on a worker card are only as stable as they were before.
- "At once when the estimate changes" relies on the redraws that were already there for the words; another project's card waits for the shell's next reading of that project.

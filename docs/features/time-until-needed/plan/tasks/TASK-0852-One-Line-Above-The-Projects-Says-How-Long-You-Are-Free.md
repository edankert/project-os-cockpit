---
type: "[[task]]"
id: TASK-0852
aliases: ["TASK-0852"]
title: "One line above the projects says how long you are free, and which project needs you next"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: 'build the three fixes, new wording and the free-for line'"]
parent: "[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"
effort: "S"
due: ""
depends: ["[[TASK-0851-The-Cards-Lead-With-The-Time-Left-And-Never-Show-A-Time-That-Has-Passed]]"]
blocks: []
related: ["[[TASK-0735-Projects-Are-Ordered-By-Their-Last-Change-Not-By-Being-Opened]]"]
tests: ["[[TST-0127-Both-Cards-Follow-The-Same-Rules-For-The-Estimate]]"]
---

# One line says how long you are free

With several projects at work, Edwin has to read every card to find out when the next one needs him. One line at the top of the Projects panel answers that.

> [!quote] Edwin, 2026-12-29, after the review of FEAT-0189
> build the three fixes, new wording and the free-for line

## The words

| Situation | The line |
|---|---|
| Nobody waits, one or more estimates open | `Free for ~12 min · project-os-dev is next` |
| The next one is past its expected time | `project-os-dev needs you any moment` |
| The next one is past its range | `project-os-dev is 12 min over` |
| Something waits on Edwin now | `2 wait for you · project-os-dev is next in ~12 min` |
| Others work with no estimate | adds `· 2 working with no time given` |
| Work goes on and no project has an estimate | `2 working with no time given` |
| Nothing works | no line |

- **It never says "Free" while something waits.** Waiting means a held permission prompt, `needs-input`, or a finished turn that still earns a card. It uses the panel's own test, so the line and the cards agree. A project with a helper running does not wait (TASK-0850).
- **"12 min over" counts from the expected time**, as on the cards (TASK-0851).
- **"Next" is the project with the earliest expected time.** A project past its range comes first.
- **The order of the projects does not change** (TASK-0735, Edwin's decision).
- Hovering lists every project with an open estimate: its name, its time and range, and what may need him sooner.
- Clicking opens the project named as next.

## Definition of Done

- [x] The line shows the words above, from one function that reads the same readings as the cards.
- [x] It redraws when an estimate, a state or the time changes, and leaves the order and the dismissed cards alone.
- [x] A dismissed card's project still counts, because its agent still works.
- [x] It fits the 239 px panel, on two lines at most. A long project name is cut before the time is.
- [x] A register row `shell.projects.free-for` and a line in DES-0017, in the same commit as the change note.
- [x] Tests for every row of the table.


## Outcome

Built 2026-12-29: `freeLine` in `renderer/project-health.ts` words the line from the cards' own readings. Evidence: `desktop/tests/free-line.test.mjs`. Measured in an offscreen Electron window at 239 px: the four ordinary wordings take one or two lines. With "12 wait for you", a very long name, "~1 h 20 min" and "12 working" the text wants three lines and is cut at two, after the time, inside "with no time given".

The register row `shell.projects.free-for` and the DES-0017 line were committed with [[CHG-20261229-A-Running-Helper-No-Longer-Calls-You-And-The-Cards-Say-How-Long-You-Are-Free]].

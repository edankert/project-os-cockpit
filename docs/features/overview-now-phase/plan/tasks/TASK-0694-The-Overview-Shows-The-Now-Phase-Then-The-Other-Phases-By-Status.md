---
type: "[[task]]"
id: TASK-0694
aliases: ["TASK-0694"]
title: "The overview's phase section shows the Now phase with its items, then the other active phases one row each, the planned phases dim and the completed phases folded"
status: superseded
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
parent: "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
effort: "L"
due: ""
depends: ["[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]"]
blocks: ["[[TASK-0696-The-Overviews-Phase-Section-Is-Proved-And-The-Register-Updated]]", "[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]"]
related: []
superseded_by: "[[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases]]"
tests: ["[[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
---

# The overview shows the Now phase, then the other phases by status

> [!warning] Superseded 2026-10-26 by [[TASK-0709-The-Overviews-Left-Pane-Lists-The-Active-Phases|TASK-0709]]
> FEAT-0164 is cancelled because DES-0017 replaces its layout. This task was never started.

`buildPhaseSection` is replaced by four parts: the Now phase with its items, the other active phases, the planned phases and the completed phases. Needs no answer from Edwin; needs TASK-0691's Now item.

## Definition of Done

- [ ] The Now phase is the phase of TASK-0691's Now item, or the focus phase with no live session. It shows its features, tasks, issues and requirements by ID and title in four groups: Doing, Needs you (what is owed for those items by today's rule), Next, and Done folded.
- [ ] When the Now item has no phase, the item and its parent are shown first, then the focus phase as above.
- [ ] Each other active phase is one row with its bar and counts, keeping ISS-0100's columns and ISS-0101's three fields, and opens in place to show its items in the same four groups.
- [ ] Planned phases are a dim compact list, one line each with ID and title. Completed phases stay folded as today.
- [ ] The Now phase follows the session: it redraws on the session event that changes the Now item.
- [ ] A project with no phases still gets the Now board.
- [ ] If the stats payload lacks a phase's requirements, the sidecar adds them (`cockpit.py`), with a Python test.
- [ ] Renderer tests: the four parts in order; the Now phase changing with the Now item; the phase-less fallback; an active phase opening in place; the Now board for a project with no phases.

## Steps

- [ ] Read `renderProjectOverview`, `buildPhaseSection`, `sortLivePhases`, `buildPhaseRow` and `buildNowBoard`.
- [ ] Check `StatsPhase.features` and `loose` for requirements; add them server-side if missing.
- [ ] Build the Now phase block, then the other parts; reuse `buildPhaseRow` for active phases.

## Notes

- The order of the page is FEAT-0164's Scope list. This task touches item 3 to 6 only; TASK-0695 removes the band above the tiles.
- FEAT-0165 later puts each phase's Needs you count on its row and folds a planned phase's decisions under it. Leave the Needs you group easy to fill from a per-phase list.

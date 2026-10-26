---
type: "[[task]]"
id: TASK-0695
aliases: ["TASK-0695"]
title: "The overview's one-line Now band goes, now the strip shows the same trail on every page"
status: superseded
phase: "[[PHASE-016-The-Overview-Answers-Questions]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-26
source: ["[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]", "Edwin 2026-10-25: '2. yes'"]
parent: "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
effort: "XS"
due: ""
depends: ["[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]"]
blocks: ["[[TASK-0696-The-Overviews-Phase-Section-Is-Proved-And-The-Register-Updated]]"]
related: []
superseded_by: "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]"
tests: ["[[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
---

# The overview's one-line Now band goes

> [!warning] Superseded 2026-10-26 by [[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail|TASK-0710]]
> FEAT-0164 is cancelled because DES-0017 replaces its layout. This task was never started.

The band at the top of the overview that shows the focus phase and feature is removed. Edwin agreed on 2026-10-25 ("2. yes"), because the strip above the terminal shows the same trail on every page (FEAT-0163). Lands after TASK-0692, so the trail is always on one of the two.

## Definition of Done

- [ ] `renderProjectOverview` no longer builds the focus band. The digest and the tiles are the first two sections.
- [ ] `buildFocusBand` and its CSS are removed if nothing else uses them. TASK-0692 may have reused its drawing for the strip's trail; keep what it reuses.
- [ ] The focus note text the band showed (`focus.note`) is checked: if nothing else shows it, say so in the change note.
- [ ] A renderer test that the overview has no focus band.

---
type: "[[test]]"
id: TST-0054
aliases: ["TST-0054"]
title: "Every stat tile lands somewhere true"
status: retired
owner: user:edwin
created: 2026-08-17
updated: 2026-10-27
tier: 1
area: "The overview"
covers: ["[[FEAT-0017]]", "[[FEAT-0023]]", "[[FEAT-0040]]", "[[FEAT-0048]]"]
related: []
level: acceptance
---

# Every stat tile lands somewhere true

**Retired 2026-10-27** ([[TASK-0710]], [[CHG-20261027-The-Overviews-Centre-Opens-On-Now-In-Detail]]): the stat tiles left the overview with DES-0017, so there is nothing to click. The counts are on the pages that list the notes.

click each of Features, Tasks, Tests, Issues, Risks. Expect: each opens a view that contains that type. (Reqs is inert by decision.) — 2026-08-10, **rendered**: all five are `<button>`, Reqs is a `<div>` — the inertness is by construction, not by a missing handler. Destinations are asserted against the live corpus by `test_every_stat_tile_lands_where_its_type_lives`, and Risks was confirmed in the constraints view by eye (`Risks · 6 · open`).

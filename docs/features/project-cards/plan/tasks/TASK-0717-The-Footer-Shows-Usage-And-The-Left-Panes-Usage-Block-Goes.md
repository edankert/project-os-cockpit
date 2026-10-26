---
type: "[[task]]"
id: TASK-0717
aliases: ["TASK-0717"]
title: "The footer shows the sidecar's state and the route on the left and the usage bars on the right, the left pane's Usage block goes, and FEAT-0169's criteria are proved"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: ["[[TASK-0716-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]]"]
blocks: []
related: []
tests: ["[[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
---

# The footer shows the sidecar's state and the route on the left and the usage bars on the right, the left pane's Usage block goes, and FEAT-0169's criteria are proved

The last part of DES-0017's build, and the close-out work for FEAT-0169.

## Definition of Done

- [ ] The footer shows the sidecar's state and the page's route on the left.
- [ ] On the right: Claude's 5-hour and 7-day usage and Codex's 7-day usage, each a full bar with its percentage, from the statusline reading and `ipc/codex-usage.ts`.
- [ ] The left pane's Usage block is removed.
- [ ] Renderer tests: the footer's parts; an unknown usage shown as unknown; no Usage block.
- [ ] Each of FEAT-0169's 8 criteria is ticked with its proof.
- [ ] TST-0105 is matched to what was built and moved from `draft` to `active`.
- [ ] PHASE-045's exit criterion for DES-0017's build is ticked once FEAT-0165 to FEAT-0169 are all done.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the footer and the Usage block's row marked moved, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

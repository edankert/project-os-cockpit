---
type: "[[task]]"
id: TASK-0717
aliases: ["TASK-0717"]
title: "The footer shows the sidecar's state and the route on the left and the usage bars on the right, the left pane's Usage block goes, and FEAT-0169's criteria are proved"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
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

- [x] The footer shows the sidecar's state and the page's route on the left. *Evidence:* unchanged in place; `account-budget.test.mjs` checks the footer's order: sidecar, route, spacer, usage.
- [x] On the right: Claude's 5-hour and 7-day usage and Codex's 7-day usage, each a full bar with its percentage, from the statusline reading and `ipc/codex-usage.ts`. *Evidence:* `#sf-usage`, drawn by `paintFooterUsage` from `footer-usage.ts`'s `footerUsage`, from the same readings the Usage block read. Live: "Claude 5h 4% 7d 70% Codex 7d –".
- [x] The left pane's Usage block is removed. *Evidence:* `buildBudgetBlock`, `budgetRow`, `budgetProviderHead` and the `.ws-budget` styles are gone, and `paintAttention` no longer appends a block.
- [x] Renderer tests: the footer's parts; an unknown usage shown as unknown; no Usage block. *Evidence:* `desktop/tests/account-budget.test.mjs`, rewritten for the footer, 4 tests; 11 mutations each failed a test.
- [x] Each of FEAT-0169's 8 criteria is ticked with its proof. *Evidence:* FEAT-0169's Verification, "Each criterion and its proof (2026-10-27)".
- [x] TST-0105 is matched to what was built and moved from `draft` to `active`. *Evidence:* TST-0105 now has the since-line, the quiet project with no card, Approve, the unknown Codex bar and a way to make a sidecar stale; it is `active`.
- [ ] PHASE-045's exit criterion for DES-0017's build is ticked once FEAT-0165 to FEAT-0169 are all done. *Not yet:* FEAT-0165 to FEAT-0169 are built but stay `doing` until Edwin walks TST-0101 to TST-0105 and each feature's independent review is done, so the criterion stays open in PHASE-045. This box closes with it.
- [x] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the footer and the Usage block's row marked moved, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* `shell.footer` is new and `shell.agents.usage` is marked moved, with a log line; [[CHG-20261027-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes]].

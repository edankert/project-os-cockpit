---
type: "[[task]]"
id: TASK-0746
aliases: ["TASK-0746"]
title: "The footer shows usage on the left, and the project's server only when it is not ready"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"On the footer/status bar, it shows on the left sidecar:ready . ~overview what is this supposed to represent? can we instead move the llm usage to the left side of the footer (review and suggest)\""
  - "Edwin, 2026-10-28, on the suggestion: \"Let's drop the address, please implement as suggested\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0717-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes]]"]
tests: []
---

# The footer shows usage on the left, and the project's server only when it is not ready

The footer's left side said "● sidecar: ready · ~overview". Edwin asked what it meant. The first part is the state of the project's sidecar, the small server that draws its pages. It is ready nearly all the time, and when it fails a red message bar already says so. The second part is the address of the page on screen: a cockpit-only name such as `~overview`, or a note's file path, which a click copied. Neither told him anything.

Now:

- Claude's and Codex's usage bars sit at the left end of the footer, where TASK-0717 had put them on the right.
- The page address is gone, and with it the click that copied it.
- The sidecar's state shows on the right, beside the theme buttons, only while it is not ready: "starting the project…" while it starts, and the failure or exit with its reason. When it is ready, or no project is open, the right side has only the theme buttons.

## Definition of Done

- [x] The footer reads usage, then a gap, then the sidecar's state, then the theme buttons; the page address and its copy are gone. *Evidence:* `index.html`: `#sf-usage`, `.sf-spacer`, `#sf-sidecar`, `.sf-theme` in that order; `#sf-path`, its separator, `refreshFooterPath` and the copy handler are removed.
- [x] The sidecar's state is hidden when ready and when no project is open, and shows while starting, failed or exited, with its reason. *Evidence:* `renderer.css` hides `.sf-sidecar[data-state="ready"]` and `[data-state="idle"]`; `setSidecarStatus` says "starting the project…", "sidecar failed (reason)" and "sidecar exited (reason)". Drawn in the live harness in all three states.
- [x] Tests hold both; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `account-budget.test.mjs` "the footer has the usage on the left…" and "the footer drops the page address…". 5 mutations each fail a test. Desktop 361 passed. Register: `shell.footer` row rewritten and a dated line; [[CHG-20261028-The-Footer-Shows-Usage-On-The-Left]].

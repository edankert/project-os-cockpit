---
type: "[[change]]"
id: CHG-20261027-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes
title: "The usage bars move from the left pane to the footer, an unknown reading is drawn as unknown, and FEAT-0169 is built"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0717-The-Footer-Shows-Usage-And-The-Left-Panes-Usage-Block-Goes]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "f6a58e9"
pr: ""
impacts: ["desktop/src/renderer/footer-usage.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Top-Bar-Holds-Only-The-Page-Icons-And-Search]]", "[[CHG-20261027-The-Projects-Panel-Shows-Each-Projects-Workers-And-Health]]", "[[CHG-20261027-The-Shell-Gathers-Each-Projects-Health-Line-And-Workers]]"]
---

# The footer shows the usage bars

## Summary

Claude's 5-hour and 7-day usage and Codex's 7-day usage are now in the footer, on the right, on every page. Each is a bar with its percentage: "Claude 5h 4% 7d 70% Codex 7d 31%". The left pane's Usage block is gone. The footer's left still shows the sidecar's state and the page's route, and the theme buttons stay at its end.

With this, FEAT-0169 is built, and so is all of DES-0017.

## What changed about the readings

The readings are the ones the Usage block drew: Claude's from the statusline, the freshest from any workspace, and Codex's from `ipc/codex-usage.ts`. Three things differ.

- **An unknown reading is drawn as unknown.** The block hid a provider it had no reading for. The footer always draws the three bars, and a missing one is an empty bar reading "–", never 0%.
- **The small print moved into the tooltip.** Each bar's tooltip says its percentage, when it resets, how old the reading is, and for the 5-hour bar the time to the cap at the current rate, when there is one.
- **"OpenAI" is now "Codex"**, DES-0017's word for the same account reading.

A reading 10 minutes old or more still marks its provider amber, as the block did. The colour thresholds are the block's: amber from 60%, red from 85%. Claude's bars are blue and Codex's green, as on the plate.

## FEAT-0169

FEAT-0169's Verification names a test for each of its eight criteria. [[TST-0105-Each-Project-Card-Carries-Its-Own-CI-And-Workers|TST-0105]] is matched to what was built and is `active`. It gains the since-line opening History, a quiet project having no card, the Approve label, the unknown Codex bar, and a way to make a sidecar stale for "restart to update".

FEAT-0169 stays `doing` until Edwin walks TST-0105 and the independent review is done. PHASE-045's exit criterion for DES-0017's build stays open for the same reason across FEAT-0165 to FEAT-0169.

## Impact

- **Renderer**: the new `footer-usage.ts` decides what each bar says; `paintFooterUsage` and `buildFooterUsageGroup` in `renderer.ts` draw it into `#sf-usage`. `buildBudgetBlock`, `budgetRow` and `budgetProviderHead` are gone, and `paintAttention` no longer appends a block.
- **Styles**: the `.sf-usage` rules replace the `.ws-budget` ones.
- **Capability register**: `shell.footer` is new and `shell.agents.usage` is marked moved, with a log line.

## Verification

- **Tests:** desktop 317 passed; pytest 2403 passed, 17 skipped.
  - `desktop/tests/account-budget.test.mjs`, rewritten for the footer, 4 tests. It covers the footer's order and the Usage block's absence; no reading drawn as unknown and Codex without Claude at the old thresholds; each provider's own reading and freshness; and a failed Codex refresh keeping the last reading while a successful one without a weekly quota clears it.
- **Mutations:** 11 mutations each failed a test. Among them: an unknown drawn as 0%, a missing Claude bar, a moved threshold, no stale mark, no age or reset in the tooltip, a progress value on an unknown bar, the poll not repainting, the cell out of order, and the script not loaded.
- **Looked at:** the live harness against this repository's sidecar showed "Claude 5h 4% 7d 70% Codex 7d –" in the footer, with the harness's lack of a Codex reading drawn as "–", and no Usage block in the left pane.

---
type: "[[change]]"
id: CHG-20261027-The-Tests-Page-Shows-The-Acceptance-Debt
title: "The Tests page shows the acceptance debt, which had no place on screen since the overview's record column went"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0718-The-Tests-Page-Shows-The-Acceptance-Debt]]", "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
commit: "d1b5aac"
pr: ""
impacts: ["desktop/src/renderer/acceptance-debt.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
---

# The Tests page shows the acceptance debt

## Summary

The Tests page has an **Acceptance debt** section, after the test run and CI and before the page's waiting rows. On this repository it reads "Acceptance debt 73", in three groups:

- "55 unverified · no test covers them": requirements no test names in `covers:`;
- "4 unresolved · open criteria on live notes";
- "14 evidence-free · ticked with nothing behind it".

Each group lists four requirements, the ID in the requirement colour with its title and status; a click opens the note. "…and 51 more" opens the rest in place, so no row is out of reach.

Acceptance debt is the gap between what the record claims and what it shows. Until [[TASK-0702]] it was a card in the overview's record column. When the column went, the sidecar kept computing the numbers and nothing on screen showed them. Edwin agreed on 2026-10-27 that they belong on the Tests page.

## What did not change

- **The route.** The section reads `/api/cockpit/acceptance-debt` (`criteria.debt_payload`) as it is.
- **No badge.** None of the debt is owed to a person on a deadline (TASK-0295's reason), so it counts on no page badge.
- **Nothing is drawn with nothing owed.** An empty group is left out, and a total of zero or a failed read draws no section.

The section is filled after the page is placed, as the test run panel is, so a slow route never holds the page up.

## Impact

- **Renderer**: the new `acceptance-debt.ts` decides the groups; `buildAcceptanceDebt`, `fillAcceptanceDebt` and `buildAcceptanceDebtRow` in `renderer.ts` place and draw them. `buildLandingRow` gained an optional `type`, so an ID can take its type's colour; its other callers are unchanged.
- **Tests**: `context-pane.test.mjs` banned the string `'Acceptance debt'` anywhere in the renderer when the record card went. It now bans the record card itself, and checks the overview draws no debt.
- **Capability register**: `shell.pages.tests.acceptance-debt` is new, with a log line.

## Verification

- **Tests:** desktop 322 passed; pytest 2403 passed, 17 skipped.
  - `desktop/tests/acceptance-debt.test.mjs`, 5 tests, runs the built `renderViewLanding`, `fillAcceptanceDebt` and `buildLandingRow` against a fake page. It covers the section's place on the Tests page and its absence from three other pages; the groups' counts, reasons and requirement colour; a row opening its note; the folded rest opening in place; no badge touched; and nothing drawn for a zero total, a failed read, or a later failed read after a good one.
- **Mutations:** 13 mutations each failed a test, among them the section on every page, after the waiting rows, never filled, an empty group drawn, a zero total drawn, the rest dropped, an untyped ID, a row that opens nothing, and a failed read leaving old rows.
- **Looked at:** the live harness against this repository's sidecar drew the three groups with the route's own counts, 55, 4 and 14.

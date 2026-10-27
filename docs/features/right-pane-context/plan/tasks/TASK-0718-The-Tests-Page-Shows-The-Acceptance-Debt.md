---
type: "[[task]]"
id: TASK-0718
aliases: ["TASK-0718"]
title: "The Tests page shows the acceptance debt the overview's record column used to show: requirements no test covers, open criteria on live notes, and criteria ticked with no evidence"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source:
  - "Edwin 2026-10-27, answering the two facts TASK-0702 left without a place: 'both suggestions agreed, add them as tasks and start TASK-0703'"
  - "[[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]], 'Where the record column's facts are now'"
parent: "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"
effort: "S"
due: ""
depends: ["[[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is]]"]
blocks: []
related: ["[[TASK-0295]]", "[[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run]]"]
tests: []
---

# The Tests page shows the acceptance debt

Acceptance debt is the gap between what the record claims and what it shows: requirements no test covers, open criteria on live notes, and criteria ticked with no evidence. Until TASK-0702 it was a card in the overview's record column. That column is gone, and on 2026-10-26 the sidecar still listed 55 unverified, 4 unresolved and 14 evidence-free items that the shell no longer showed anywhere. Edwin agreed on 2026-10-27 that it belongs on the Tests page.

## Definition of Done

- [x] The Tests page (`~tests`) has an "Acceptance debt" section after the test run and CI, and before the page's waiting rows. Its heading carries the total. *Evidence:* `renderViewLanding` places `#acceptance-debt` after `buildTestRunPanel` and before the lead and waiting rows; its heading reads "Acceptance debt 73" on this repository.
- [x] Three groups, each with its count and a one-line reason: unverified ("no test covers them"), unresolved ("open criteria on live notes") and evidence-free ("ticked with nothing behind it"). An empty group is not drawn, and with a total of zero the section is not drawn. *Evidence:* `acceptanceDebtModel` in `acceptance-debt.ts`; live: "55 unverified · no test covers them", "4 unresolved · open criteria on live notes", "14 evidence-free · ticked with nothing behind it", the route's own counts.
- [x] Each group lists its first few rows (ID in its type's colour, title); clicking a row opens the note. The rest are counted ("…and 51 more") and open in place on a click, so no row is dropped. *Evidence:* four rows per group through `buildLandingRow`, which gained an optional `type` for the ID's colour; "…and 51 more" appends the rest in place.
- [x] The section reads `/api/cockpit/acceptance-debt`, unchanged, and is filled after the page is placed, so a slow route never holds up the page. *Evidence:* `fillAcceptanceDebt` runs after `docView.appendChild(page)` and looks the section up again after the fetch.
- [x] The debt adds nothing to any badge: none of it is owed to a person on a deadline (TASK-0295's reason). *Evidence:* the section never touches `.mode-badge`; the test checks no badge query runs.
- [x] Renderer tests: the section on the Tests page and nowhere else; the three groups from a fixture; an empty group absent; the total of zero drawing nothing; every row reachable. *Evidence:* `desktop/tests/acceptance-debt.test.mjs`, 5 tests; 13 mutations each failed a test.
- [x] The change note and the capability register (`docs/reference/cockpit-capability-register.md`) say where acceptance debt is reached, in the same commit (CLAUDE.md, "A sibling application tracks this cockpit's capability"). *Evidence:* `shell.pages.tests.acceptance-debt` is new, with a log line; [[CHG-20261027-The-Tests-Page-Shows-The-Acceptance-Debt]].

## Steps

- [x] Read the removed `fillAcceptanceDebtCard` (`git show 2b6799e^:desktop/src/renderer/renderer.ts`) and `criteria.debt_payload`.
- [x] Add the section in `renderViewLanding` beside `buildTestRunPanel`.

## Notes

- `renderViewLanding('tests')` in `renderer.ts` draws the page: the head, the test run panel (FEAT-0161), the lead and the waiting rows.

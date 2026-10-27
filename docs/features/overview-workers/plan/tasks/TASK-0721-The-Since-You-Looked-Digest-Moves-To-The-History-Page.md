---
type: "[[task]]"
id: TASK-0721
aliases: ["TASK-0721"]
title: "The Since you looked digest and its Caught up button move from the overview to the top of the History page"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: ["[[TASK-0713-The-Overview-Shows-The-Commits-Since-The-Last-Push-By-Feature]]"]
blocks: []
related: ["[[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health]]"]
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# The Since you looked digest and its Caught up button move from the overview to the top of the History page

Edwin answered FEAT-0168 open question 1 on 2026-10-27 with option (b): the digest and its Caught up button move to the top of the History page, and the project card's since-line opens it. The overview keeps DES-0017's three sections and nothing above them.

## Definition of Done

- [x] The overview no longer draws the Since you looked digest. *Evidence:* `renderProjectOverview` no longer calls `mountDigestBand`. `desktop/tests/now-detail.test.mjs` and `desktop/tests/digest-on-history.test.mjs` assert it.
- [x] The History page draws it at the top while the mark is behind, with Caught up at its end, unchanged: Caught up still posts the digest's `computed_at`. *Evidence:* `renderHistoryPage` mounts the band after its paint, under the page's heading and above the contribution grid. The band and Caught up are unchanged. A band whose fetch returns after the page was left is not drawn. `desktop/tests/digest-on-history.test.mjs`, "the band sits under the heading and ends with Caught up, which posts computed_at"; `tests/test_tests_view.py`'s Caught up tests pass unchanged.
- [x] Opened at a date (`~history/<date>`), the page does not draw the digest, so the date the page scrolled to stays in view. *Evidence:* `if (!at) void mountDigestBand();`. `desktop/tests/digest-on-history.test.mjs`.
- [x] The digest's "+ N more" line no longer says "open History for the rest", since it is on History. *Evidence:* it now reads "+ N more in the history below". `desktop/tests/digest-on-history.test.mjs`.
- [x] TASK-0715's project card since-line opens `~history` (added to its Definition of Done). *Evidence:* TASK-0715's Definition of Done has the line.
- [x] Tests updated: the overview draws no digest; the History page mounts it; the Caught up tests unchanged. *Evidence:* `desktop/tests/digest-on-history.test.mjs`, 3 tests; `now-detail.test.mjs` asserts the overview draws no digest. Desktop 306 passed; pytest 2399 passed, 17 skipped. 6 mutations each failed a test.
- [x] The capability register's `shell.pages.overview` and `shell.pages.history` rows get dated lines, in the same commit as the change note. *Evidence:* dated lines on `shell.pages.overview` and `shell.pages.history`, and a log line; [[CHG-20261027-The-Since-You-Looked-Digest-Moves-To-The-History-Page]].

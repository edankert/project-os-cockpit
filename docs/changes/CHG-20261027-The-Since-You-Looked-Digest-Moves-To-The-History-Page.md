---
type: "[[change]]"
id: CHG-20261027-The-Since-You-Looked-Digest-Moves-To-The-History-Page
title: "The Since you looked digest and its Caught up button move from the overview to the top of the History page"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0721-The-Since-You-Looked-Digest-Moves-To-The-History-Page]]", "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
commit: "4a2b68d"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Overview-Ends-With-Since-The-Last-Push]]"]
---

# The Since you looked digest moves to the History page

## Summary

The Since you looked digest and its Caught up button are no longer on the overview. They sit at the top of the History page, under its heading and above the contribution grid, while there is anything since you last looked. The overview's centre now holds DES-0017's three sections and nothing above them.

This is Edwin's answer to FEAT-0168 open question 1, option (b). The other half of that answer is the project card's since-line opening the History page; it is in [[TASK-0715]]'s Definition of Done, because the project cards are built there.

## What did not change

- **Caught up** still sits at the end of the digest, still posts the digest's `computed_at` rather than the moment of the click, and still removes the band.
- **The band is still absent** when nothing has happened since the mark.

## Small differences

- **A dated History page does not draw the digest.** `~history/<date>` opens scrolled to that date, and a band arriving after the paint would push it out of view.
- **The "+ N more" line** now reads "+ N more in the history below", since the rest is on the same page.
- **A band whose fetch finishes after you left the History page is dropped**, rather than landing on whichever page is showing.

The capability register's `shell.pages.overview` and `shell.pages.history` rows gain dated lines, with a log line.

## Verification

- **Tests:** desktop 306 passed; pytest 2399 passed, 17 skipped.
  - `desktop/tests/digest-on-history.test.mjs`, 3 tests, runs the built `mountDigestBand` against a fake History page. It checks the band sits under the heading, Caught up posts `computed_at` and removes the band, nothing is drawn with nothing behind the mark or on a page left mid-fetch, the more line, and the dated page.
  - `desktop/tests/now-detail.test.mjs` asserts the overview draws no digest.
  - `tests/test_tests_view.py`'s Caught up tests pass unchanged.
- **Mutations:** 6 mutations each failed a test: History never mounting the band, a dated page mounting it, the band back on the overview, no check that the page is still History, the band above the heading, and the old more line.

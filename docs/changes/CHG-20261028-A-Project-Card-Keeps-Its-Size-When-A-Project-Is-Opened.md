---
type: "[[change]]"
id: CHG-20261028-A-Project-Card-Keeps-Its-Size-When-A-Project-Is-Opened
title: "A project card keeps its size when a project is opened, and a failed digest read keeps the need-you line"
status: merged
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source: ["[[TASK-0742-A-Project-Card-Keeps-Its-Size-When-A-Project-Is-Opened]]"]
commit: "f4587df"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261028-An-Old-Reading-Is-An-Open-Grey-Dot-And-One-Missed-Read-Changes-Nothing]]"]
---

# A project card keeps its size when a project is opened

## Summary

Opening a project no longer makes its card in the Projects panel change size twice. The open project's card reads the right pane's session, so that its workers match the worker cards. At the moment of opening, the right pane still held the previous project's session, and a moment later it held none. So the card showed the previous project's workers and cost, then no workers, then its own. Now the card reads the right pane's session only once that session is the open project's own. Until then it shows what it showed before it was opened. A session reading that lands after you have switched projects is also no longer shown as the new project's.

The since-line ("3 need you · 144 status changes · since 3d ago") no longer loses its counts when a sidecar's digest read fails. The sidecar says the digest is unavailable when its `git log` fails or times out, and the panel took that as zero changes. Now an unavailable digest is ignored and the line keeps its last reading.

## Risk scan

None applies.

## Verification

- `desktop/tests/project-cards.test.mjs`: the open card reads the right pane's session only when it was read for that project; an unavailable digest leaves the last counts; a late session reading is dropped. 4 mutations each fail a test.
- Desktop 357 passed.

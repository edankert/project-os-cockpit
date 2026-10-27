---
type: "[[feature]]"
id: FEAT-0166
aliases: ["FEAT-0166"]
title: "The right pane shows one note's context on every page, naming whose note it is, and a card's finished rows fold into one line"
status: doing
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source:
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], sections 'The right pane, context' and 'Where the data comes from'"
  - "Edwin 2026-10-26, accepting DES-0017: 'I am happy, please write up the design and then split up the build into tasks'"
goal: "On every page, including the overview, the top of the right pane shows the context of one note: the open note, or on the overview the selected worker's note. Its first line says which note it is and whose. In a card that mixes open and finished rows, the finished rows fold into one line that a click opens."
requirements: []
tasks:
  - "[[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is]]"
  - "[[TASK-0708-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]"
  - "[[TASK-0718-The-Tests-Page-Shows-The-Acceptance-Debt]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"
design: "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
  - "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[TASK-0269]]"
  - "[[TASK-0274]]"
---

# The right pane shows one note's context on every page

The right pane's top half shows the context of one note on every page. On the overview, where no note is open, that is the note of the selected worker, main's by default, instead of today's record column. This is the first part of [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]]'s build, because the worker cards ([[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane|FEAT-0167]]) sit below it and its first line replaces the trail in the band above the terminal. The acceptance check is [[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page|TST-0102]].

## Goal

Edwin cannot tell from the cockpit which note the work is about. Today the right pane shows a note's links and backlinks only when a note is open, and on the overview it shows a record column (decisions, verification, reviewed, unreleased) that answers no question about the present. After this feature the right pane always shows one note's context, and says whose note it is.

## Scope

**In:**

- On a page with a note open, the right pane shows that note's context, as today.
- On the overview, it shows the context of the selected worker's note. Main's card is selected by default; until FEAT-0167's cards exist, it is always main's note, the Now item ([[TASK-0691]]).
- The first line: the worker's dot, the note's ID in its type's colour, the title, and "main's note" or "the open note".
- Today's context cards, unchanged: "Links from this note" and "Backlinks", one bordered card per note type, the heading with plural type name, open/close arrow and a summary such as "4 · 2 done", a card whose items are all finished staying closed, rows with the ID in its type's colour, the title, the AGENT chip, and a status pill only when the card's statuses differ. No row has a square or any other mark in front of it.
- The context scrolls, and its bottom edge fades out above whatever sits below it.
- The overview's record column leaves the right pane.
- In a card that mixes open and finished items, the finished rows fold into one line at the bottom, such as "▸ 3 done", followed by one small green square per row. Clicking the line opens the rows; hovering a square names its row.

**Out:**

- The worker cards below the context. That is [[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane|FEAT-0167]]; selecting a card to switch the context is its TASK-0703.
- A filter of any kind. The fold hides nothing: every finished row is one click away and named on hover. [[TASK-0269]] removed the hide-completed filter from this pane, and this is the line between the two.
- The sidecar's own tablet HTML (mode 1).
- Narrow windows and dark mode, which DES-0017 leaves out of scope. The colours come from existing tokens and type colours.

## Decisions

1. **The layout is DES-0017's**, accepted by Edwin on 2026-10-26.
2. **On the overview with no live session, the context shows the focus item** (planner). DES-0017 says main's note; with no session, main's note is the Now item TASK-0691 already falls back to, which is the focus item.
3. **The record column is removed, not moved** (planner, from DES-0017: "The overview's record column leaves the right pane"). Its facts have their own pages (decisions, verification, release). The capability register row says where each one is reached.
4. **Acceptance debt moves to the Tests page** (Edwin, 2026-10-27: "both suggestions agreed"). It was the one record-column fact with no other page; [[TASK-0718-The-Tests-Page-Shows-The-Acceptance-Debt|TASK-0718]] builds it.

## Acceptance Criteria

1. On every page with a note open, the right pane's first line names that note with "the open note", and today's context cards follow unchanged.
2. On the overview, the right pane shows the context of main's note, with "main's note" on its first line, and the record column is gone.
3. Every note ID in the pane is in its type's colour from `cockpit.css`; none is link blue.
4. The context scrolls on its own, and its bottom edge fades.
5. In a card mixing open and finished rows, the finished rows are one line "▸ N done" with N squares, each the overview's square in its note's type colour; a click opens them; hovering a square names its row. A card whose rows are all finished stays closed, as today. *(Amended 2026-10-27, TASK-0708: "N green squares" became the overview's square in each note's type colour. A finished task's square is green, but a finished test's or issue's is not, and Edwin asked on 2026-10-27 for one colour code for squares, the overview's.)*
6. No row anywhere in the context has a square or mark in front of it.

## Findings

- **Where the code is.** `renderRightPane` (`desktop/src/renderer/renderer.ts`, around line 14396) draws the pane from `/api/cockpit/context`; `renderContextGroup` (around 14436) draws a card. The comments there for [[TASK-0269]] and [[TASK-0274]] record why the pane is not kept in step with the navigator and why a closed card is allowed where a filter was not. Read them before changing a card.
- **The overview has no open note today**, so the pane draws the record column instead. The context route already answers for any note ID, so the overview only has to ask for main's note.
- **Main's note** is the Now item served on `/api/cockpit/state` ([[TASK-0691]]).

## Impact analysis (2026-10-26)

Checked: `shell.context.pane` in the capability register, [[TASK-0269]] and [[TASK-0274]], [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]] (its trail is replaced by this first line once FEAT-0167 removes the band), REQ-0022 (the overview's state above its history).

1. **TASK-0269.** The fold keeps every row reachable and named, so it is not the filter TASK-0269 removed. Consistent.
2. **REQ-0022.** Its criteria speak of the overview's centre, which FEAT-0168 changes; the right pane is not in them. No conflict here.

No requirement conflicts.

## Risk scan (2026-10-26)

No trigger applies: no dependency, environment variable, path, long-running step or credential. The pane reads `/api/cockpit/context` and `/api/cockpit/state`, which it already reads.

## Verification

TASK-0702 (2026-10-26, [[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]) built criteria 1 to 4 and 6. TASK-0708 (2026-10-27, [[CHG-20261027-A-Context-Cards-Finished-Rows-Fold-Into-One-Line]]) built criterion 5. Every task is done.

Each criterion and what proves it. These are automated tests; the walk on screen is [[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page|TST-0102]], which Edwin has not run yet.

- [x] 1. On a page with a note open, the first line names it with "the open note", and the cards follow: `desktop/tests/context-pane.test.mjs`, "a page with a note open shows that note" and "a virtual page about one note shows that note".
- [x] 2. On the overview, main's note's context, with "main's note", and no record column: `desktop/tests/context-pane.test.mjs`, "the overview shows main's note", "with no live session main's note is the focus item" and "the record column is gone from the overview".
- [x] 3. Every note ID in its type's colour, none link blue: `desktop/tests/context-pane.test.mjs`, "the first line's ID is in its type's colour".
- [x] 4. The context scrolls on its own and its bottom edge fades: `desktop/tests/context-pane.test.mjs`, "the context scrolls on its own and its bottom edge fades".
- [x] 5. A mixed card's finished rows fold into "▸ N done" and the overview's squares; a click opens them; hover names a row; an all-finished card stays closed: `desktop/tests/context-fold.test.mjs`, all five tests, running the built `renderContextGroup`; `tests/test_context_squares.py`, the sidecar's `square` equal to the overview's.
- [x] 6. No row has a square or mark in front of it: `desktop/tests/context-pane.test.mjs`, "no context row has a square or any other mark in front of it" (narrowed on 2026-10-27 to the drawing calls, since the fold's squares sit on their own line), and `desktop/tests/context-fold.test.mjs`, which checks every square is on the fold's line.

FEAT-0166 stays `doing` until Edwin walks TST-0102 after restarting the app, and until its independent review.

## Links

- Design: [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]
- Phase: [[PHASE-045-The-Cockpit-In-Layers]]
- Acceptance: [[TST-0102-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]
- Code: `desktop/src/renderer/renderer.ts` (`renderRightPane`, `renderContextGroup`), `/api/cockpit/context`

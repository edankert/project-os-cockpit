---
type: "[[change]]"
id: CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page
title: "The right pane shows one note's context on every page, names whose note it is, and the overview's record column is gone"
status: merged
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is]]", "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "2b6799e"
pr: ""
impacts: ["desktop/src/renderer/context-pane.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261026-Each-Row-Above-The-Terminal-Shows-That-Workers-Context-Cache-And-Cost]]"]
---

# The right pane shows one note's context on every page

## Summary

The right pane now shows the links and backlinks of one note on every page, and its first line says which note and whose it is. On a page about one note, that is the open note. On the overview, and on any page that is about no one note, it is main's note: the item the main session works on now, or the focus item when no session is live. The overview's record column, which filled the right pane until now, is gone. This is the first step of DES-0017's build.

## What you see

- **The first line** reads, for example, "● TASK-0702 The right pane shows… main's note". The dot is main's blue. The ID is in its type's colour, as every other ID is. On a page about one note it ends "the open note", with main's dot only when that note is main's Now item.
- **A worker's note opens on a click** of its first line. The open note's line does nothing, because you are already on it.
- **The cards below are unchanged:** "Links from this note" and "Backlinks", one card per note type, as before.
- **The context scrolls by itself, and its bottom edge fades.** The worker cards (TASK-0703) will sit below it.
- **Which pages count as "about one note":** a document, and a virtual page whose route ends in a note ID. Examples are `~overview/PHASE-045`, `~design/DES-0017`, `~tests/TST-0102/run` and `~release/REL-0001/FEAT-0086`. The overview, `~release/next`, `~checks`, `~history`, `~agents` and a session page show main's note.
- **The pane follows main.** When main moves to another note, a page showing main's note redraws it. A page with a note open stays on that note.

## Where the record column's facts are now

The column held seven cards. DES-0017 removes the column; these are the places each fact can still be found.

| Card | Reached now |
| --- | --- |
| Decisions | The Intent page lists every ADR; a note's own decisions are in its context. |
| Verification (tests passing, validator errors) | The Tests page; the validator's errors also show in the panel that opens from the strip above the terminal, which TASK-0703 removes. |
| The warning that the sidecar runs older code | Nowhere in the shell until TASK-0715 puts "restart" on the project card. `/api/cockpit/runtime` still serves it. |
| Reviewed | The Review page's Reviewed register. |
| Unreleased, with "Draft release note" | The Release page's "Next release", which lists the done work and offers "Name the version". |
| Acceptance debt | **Nowhere in the shell.** `/api/cockpit/acceptance-debt` still serves it: on 2026-10-26 it listed 55 unverified, 4 unresolved and 14 evidence-free items. |
| The link to open review requests | **Nowhere in the shell.** The `~review` route still works, and the review ledger held 2 open entries on 2026-10-26. |
| The corpus counters (FEAT 168 · TASK 711 …) | The overview's tiles, until FEAT-0168 replaces them. |
| Pinned | The Library navigator's Pinned group. |

Two facts, acceptance debt and the open review requests, have no other place in the shell. They were put to Edwin with this change, and on 2026-10-27 he agreed both suggested homes: acceptance debt on the Tests page ([[TASK-0718-The-Tests-Page-Shows-The-Acceptance-Debt|TASK-0718]]) and a Review row under "No phase" in the left pane's waiting list ([[TASK-0719-The-No-Phase-Line-Has-A-Review-Row-For-Open-Agent-Requests|TASK-0719]]).

## Who notices

- **Edwin, on every page.** The right pane always has a note in it, and says whose.
- **Deck** tracks this through `shell.context.pane` in the capability register. No sidecar route changed, and the routes the record column read are still served.
- **The cockpit needs a restart** to show this, because the window runs the renderer it was built with.

## Verification

- `desktop/tests/context-pane.test.mjs`, ten tests: the first line on a note page; virtual pages about one note; the overview drawing main's note; the focus item with no live session; a selected worker's note and the fall back to main; the record column gone; every page reaching one loader with no page clearing the pane itself; the ID in its type's colour; the scroll and fade; no square or mark before a row.
- Desktop suite: 260 passed. Python suite: 2351 passed, 16 skipped, with the four failures it showed fixed (two raw IDs, a renamed test named in TST-0022, and TST-0101's snapshot phase, left stale when the planner moved it).
- Python tests that read the removed code were changed to say where each fact lives now. `tests/test_verification_card_names_errors.py` was deleted, because the card it guarded is gone.
- Seen in a separate Electron instance against the live sidecar, at 1600 px: the overview, the FEAT-0166 page and the release page.

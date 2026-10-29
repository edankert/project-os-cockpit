---
type: "[[task]]"
id: TASK-0779
aliases: ["TASK-0779"]
title: "The sidecar makes a card for any row on the overview that waits on Edwin"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D10 and round 3 scenario 9"]
parent: "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"
effort: "M"
due: ""
depends: ["[[TASK-0771-A-Whole-Item-Is-Accepted-Or-Sent-Back-From-The-Bar]]", "[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]"]
blocks: ["[[TASK-0780-An-Overview-Row-Opens-In-The-Bar-And-Answering-Returns-To-The-List]]"]
related: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
tests: ["[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
---

# The sidecar makes a card for any row on the overview that waits on Edwin

The overview's rows come from `/api/cockpit/obligations`, not from the card store. Selecting a row must put a card in the bar, so each kind of row needs a card. This task makes the sidecar build one on request.

## Definition of Done
- [x] For each kind of overview row, the sidecar returns a card: a requirement, ADR or design to decide becomes an `accept` card; a test to walk becomes a `checks` card; an issue at triage becomes a `triage` card; an agent's question is its own card.
- [x] A row kind with no card yet returns a card that opens its note and offers Later only, rather than failing.
- [x] `tests/test_card_rows.py` covers each row kind on this repo's own rows.

## Files it touches
- `src/project_os_cockpit/card_rows.py` (new).
- `src/project_os_cockpit/server.py`: one route that returns the card for a row.
- `src/project_os_cockpit/obligations.py`: read only.
- `tests/test_card_rows.py` (new).

## Notes
- **The route** is `POST /api/cockpit/cards/row` with `{id}`. A live card's own ID returns that card, which is how an agent's question is its own card. The review ledger's agent requests get the Later-only card, because answering a card cannot yet close a ledger entry.
- **Where TASK-0771 and TASK-0773 plug in.** Until `card_item.py` and `card_checks.py` exist, `accept` and `checks` cards are drawn and answered as questions. Once they register, `card_rows.card_for_row` runs their `check` on a row's card exactly as `POST /api/cockpit/cards` does, and their `answer` runs when Edwin answers. A check that refuses a row, such as a feature with no human move, gives the Later-only card instead of an error.
- **Triage** has its own module, `card_triage.py` (TASK-0781). TASK-0771 also names an issue at triage among the `accept` card's notes; whichever lands second should leave one of the two.

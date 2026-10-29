---
type: "[[task]]"
id: TASK-0771
aliases: ["TASK-0771"]
title: "A whole item is accepted or sent back from the bar"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], round 3 scenario 5"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0760-The-Status-Row-And-The-Review-Desk-Use-The-Five-Answers]]", "[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
blocks: ["[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]"]
related: ["[[REQ-0026-Only-Human-Owned-Transitions]]"]
tests: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# A whole item is accepted or sent back from the bar

A card of kind `accept` asks Edwin to judge a whole item: a requirement, an ADR, a design or an issue at triage. Accept and Decline make the same status change and the same record as the status row. Sending back asks for one line and delivers it.

**Features at review: built to reading (a), which Edwin confirmed on 2026-10-29.**

## Definition of Done
- [x] An `accept` card offers the moves `GET /api/notes/actions` offers for that note today, under the five answer words. The bar holds no list of statuses (REQ-0026).
- [x] Accept and Decline go through `stamp_transition`: the same status change and the same Decision record line as the status row, and only with Edwin's signature (FEAT-0170).
- [x] Change (send back) asks for one line, writes it as a Decision record line, and delivers it to the session.
- [x] A card for a note with no human move today is refused when filed, with the reason.
- [x] `tests/test_card_item.py` covers each line.

## Files it touches
- `src/project_os_cockpit/card_item.py` (new), registered through TASK-0761's table.
- `desktop/src/renderer/bar-item.ts` (new), only if a third move such as Defer needs its own drawing.
- `tests/test_card_item.py` (new).

## Question for Edwin, answered
**Answered by Edwin, 2026-10-29:** "record verdict and have agent close". That is reading (a), as built: Accept records his review verdict and the agent closes the feature out; REQ-0026 is unchanged.

- FEAT-0174 says "Accepting a feature at review from the bar makes the same status change and record as the status row", and round 3's scenario 5 writes "review → done". But the status row offers no move for a feature: `HUMAN_TRANSITIONS` has no `feature` entry, and REQ-0026 forbids the cockpit from writing `done`, which is agent-owned close-out behind the verification gate. Readings: (a) Accept on a feature records Edwin's review verdict (a human review satisfies the review gate) and asks the agent to close the feature out; (b) the cockpit gains a human move `review → done`, which needs REQ-0026 amended. Recommendation: (a). It needs no requirement change.

## Assumptions (the first two confirmed by Edwin, 2026-10-29)

- **A feature at review: reading (a).** Accept records Edwin's review verdict and asks the agent to close the feature out. It adds no human `review → done` move, and REQ-0026 is unchanged. The verdict is `approved` under Edwin's name in `reviewed_by`, `review_date` and `review_verdict`, with a Decision record line "Accepted at review". If another reviewer's verdict is already there, it is kept (ISS-0253: a verdict is answered, not flipped), and the acceptance is the Decision record line alone. Decline is not offered for a feature at review; Change sends it back.
- **Defer on an issue at triage is one of the card's own options**, not Later. Pick it with `1`, and the Accept button then reads "Defer". Later still only puts the card away.

## What was built (2026-10-29)

- `card_item.py` registers the `accept` kind. At filing it reads the note's type and status from the index and offers `note_writes.legal_actions`, the list `GET /api/notes/actions` returns. Each move is shown under Accept (`Approve`, `Accept`), Decline (`Decline`, `Supersede`) or as the card's own option (anything else). Both words of each pair are mapped, so the card holds before and after TASK-0760's rename.
- Accept and Decline read the moves again when Edwin answers, and call `stamp_transition` with his name. The status change and the Decision record heading are the status row's. The card's title and Edwin's words go in the record's text.
- An unsigned answer cannot move a status: the card stays open with a message naming FEAT-0170.
- Change and Reply write a Decision record line and deliver it, as a question does.
- A note with no human move today is refused at filing, naming its type, its status and REQ-0026.
- `note_writes.record_human_review` writes the review fields for a feature at review. It refuses anyone but a `user:` reviewer and anything but a feature at `review`.
- `bar-item.ts` draws what each answer does to the note ("Accept makes it open; Decline makes it declined") and the card's own moves. It holds no list of statuses.

## Evidence

- `tests/test_card_item.py`: 13 tests. One answers a requirement from the bar and another from the status row, and compares the status and the Decision record heading.
- `desktop/tests/bar-design.test.mjs`: the item card's drawing, the picked move named on Accept and sent as `payload.move`, and no Decline for a feature at review.
- Checked in a hidden Electron window: an issue card showed "Defer → deferred" as option 1, and after `1` the Accept button read "Defer".

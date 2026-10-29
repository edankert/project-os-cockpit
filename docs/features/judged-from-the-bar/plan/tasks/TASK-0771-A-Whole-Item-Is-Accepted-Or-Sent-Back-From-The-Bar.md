---
type: "[[task]]"
id: TASK-0771
aliases: ["TASK-0771"]
title: "A whole item is accepted or sent back from the bar"
status: backlog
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
tests: []
---

# A whole item is accepted or sent back from the bar

A card of kind `accept` asks Edwin to judge a whole item: a requirement, an ADR, a design or an issue at triage. Accept and Decline make the same status change and the same record as the status row. Sending back asks for one line and delivers it.

**Blocked for features at review.** See the open question below; the other types can be built.

## Definition of Done
- [ ] An `accept` card offers the moves `GET /api/notes/actions` offers for that note today, under the five answer words. The bar holds no list of statuses (REQ-0026).
- [ ] Accept and Decline go through `stamp_transition`: the same status change and the same Decision record line as the status row, and only with Edwin's signature (FEAT-0170).
- [ ] Change (send back) asks for one line, writes it as a Decision record line, and delivers it to the session.
- [ ] A card for a note with no human move today is refused when filed, with the reason.
- [ ] `tests/test_card_item.py` covers each line.

## Files it touches
- `src/project_os_cockpit/card_item.py` (new), registered through TASK-0761's table.
- `desktop/src/renderer/bar-item.ts` (new), only if a third move such as Defer needs its own drawing.
- `tests/test_card_item.py` (new).

## Open question (Edwin)
- FEAT-0174 says "Accepting a feature at review from the bar makes the same status change and record as the status row", and round 3's scenario 5 writes "review → done". But the status row offers no move for a feature: `HUMAN_TRANSITIONS` has no `feature` entry, and REQ-0026 forbids the cockpit from writing `done`, which is agent-owned close-out behind the verification gate. Readings: (a) Accept on a feature records Edwin's review verdict (a human review satisfies the review gate) and asks the agent to close the feature out; (b) the cockpit gains a human move `review → done`, which needs REQ-0026 amended. Recommendation: (a). It needs no requirement change.

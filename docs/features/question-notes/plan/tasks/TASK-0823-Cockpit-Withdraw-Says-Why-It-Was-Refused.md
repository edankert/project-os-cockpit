---
type: "[[task]]"
id: TASK-0823
aliases: ["TASK-0823"]
title: "cockpit withdraw on a card Edwin already answered says why it was refused, not only HTTP 404"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Observed 2026-11-20 by the implementing session: `cockpit withdraw` on an answered card printed only 'cockpit withdraw: HTTP 404'"
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0816-An-Agent-Withdraws-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing]]", "[[ISS-0331]]"]
tests: []
---

# cockpit withdraw says why it was refused

An agent that runs `cockpit withdraw <card>` on a card Edwin has already answered sees only "cockpit withdraw: HTTP 404". It cannot tell whether the card ID was wrong or the card was answered. TASK-0816 promised that a refused withdraw says why, and this case does not.

## Definition of Done

- [x] Withdrawing a card that was answered, lapsed or already withdrawn prints a sentence that says which, with the card ID.
- [x] Withdrawing a card ID that does not exist prints that no such card exists in this project.
- [x] Every refusal the sidecar sends carries an `error` message (it already did), and a bare 404 from a sidecar without the route is explained.
- [x] Python tests: an answered card, an unknown ID, and the CLI's printed line for each.

## Steps

- [x] Find why the refusal had no message. *(The guess was wrong; see Outcome.)*
- [x] Check `_serve_card_withdraw` in `server.py` passes the message through; it already sends `str(exc)` as `error`.
- [x] Tests; run the Python suite.

## Notes

- **Cause, as far as known.** The route answers 404 when `CardStore.withdraw` raises `NoSuchCard`, and the CLI prints `HTTP 404` only when the reply's `error` is empty. So the exception for this case carries no message. Confirm before fixing.
- It is in this feature because it is small and in the same card code; it does not depend on any other task.
- Files: `src/project_os_cockpit/cards.py`, possibly `server.py` and `cli.py`, and their tests.

## Outcome (2026-11-20)

**The cause was not the guess.** `CardStore.withdraw` already raised a message for every refusal, and `cmd_withdraw` already printed it. The "HTTP 404" came from Edwin's running sidecar, which was started before the withdraw route existed (TASK-0816 takes effect at a cockpit restart), so it answered an unknown route with a bare 404. `cmd_withdraw` now says the sidecar has no withdraw route and asks for a restart. Tests in `tests/test_card_withdraw.py`: a stand-in server answering a bare 404, and an unknown card ID through a real sidecar ("no card 'c-nope'").

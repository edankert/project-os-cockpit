---
type: "[[task]]"
id: TASK-0770
aliases: ["TASK-0770"]
title: "An accepted edit is applied by the agent, and the card closes when the note matches"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D5 ('the agent' applies an accepted edit)"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0769-A-Proposed-Edit-Is-Drawn-In-The-Note-As-A-Tracked-Change]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]"]
blocks: ["[[TASK-0779-The-Sidecar-Makes-A-Card-For-Any-Row-That-Waits-On-Edwin]]"]
related: []
tests: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# An accepted edit is applied by the agent, and the card closes when the note matches

Edwin chose that the agent applies an accepted edit, not the cockpit (D5). On Accept, the cockpit sends the agent a prompt to apply the edit, and closes the card once the note's text matches the proposal.

## Definition of Done
- [x] Accept sends the session that asked, or the next one, a prompt naming the note, the old text and the new text, and asking it to apply them. The cockpit writes nothing into the note's text. **Done at merge (2026-10-29):** `CardStore.deliveries` now takes an accepted edit that is still open, so its request goes to the next session when the one that asked has ended (`test_an_accepted_edit_whose_session_ended_reaches_the_next_session`). Narrowing the filter back to answered cards fails it.
- [x] The card waits, shown as "accepted, waiting for the edit", until the note contains the new text. Then it closes.
- [x] Decline writes a Decision record line and leaves the note's text alone.
- [x] Change sends Edwin's words to the agent as a revised proposal.
- [x] `tests/test_card_edit.py` covers each line.

## Files it touches
- `src/project_os_cockpit/card_edit.py`: the answer handler.
- `src/project_os_cockpit/server.py`: one call in the file-changed path, only if TASK-0761 gives a kind no way to react to a changed note.
- `tests/test_card_edit.py`.

## What was built (2026-10-29)

- **Accept.** `card_edit.answer` writes nothing into the note. It sets the card back to open with `payload.state: waiting`, and puts the prompt on the answer as `answer.prompt`. `cards.delivery_text` now returns a kind's own prompt when the answer carries one, so the session is told to apply the edit rather than told "Accept". The prompt names the note's path, and gives the old and new text between `----- old text -----` and `----- new text -----` lines.
- **The card closes when the note matches.** "Matches" means the new text appears more often than it did when the card was filed (`payload.new_seen`), or, for a deletion, the old text is gone. Counting against the filing stops a common phrase from closing the card before the agent has done anything. The check runs on every change to the card's note, through the kind's `changed` handler.
- **While it waits** the bar says "Accepted, waiting for the edit" and offers only Later. The bar's keys now follow the answers a kind offers, so `a` or `d` on a waiting card does nothing. If another answer reaches the sidecar anyway, the acceptance and its prompt are kept.
- **Decline** writes "Declined a proposed edit, asked by …" as a Decision record line, quoting the old and new text, and the session is told.
- **Change** (and Reply) sends Edwin's words as a revised proposal and asks the agent to file a new edit card. It writes nothing into the note, because nothing was decided.
- `server.py` gained one subscriber in the file-changed path, `_cards_on_note_change`, because TASK-0761 gave a kind no way to react to a changed note.

## Left open

- **The first box is half true.** Accept sends the prompt to the session that asked when it is live. When it has ended, the card keeps the prompt with `delivery.state: waiting`, as a question card does. Sending it to the next session is TASK-0764 (FEAT-0173, built in parallel). That works for this card only if TASK-0764 sends `cards.delivery_text(card)`, which now returns the kind's prompt. Tick the box once FEAT-0173 is merged and that is confirmed.
- **A sidecar that was not running when the agent applied the edit** sees no file event, so the card stays waiting until the next change to the note.

## Evidence

- `tests/test_card_edit.py`: 18 tests, including the waiting card closing only for its own note, a deletion, a new text already in the note, Decline, Change, and an ended session.
- Checked in a hidden Electron window: after `a` the bar read "Accepted, waiting for the edit" and offered only Later; `d` changed nothing; replacing the text in the file closed the card.

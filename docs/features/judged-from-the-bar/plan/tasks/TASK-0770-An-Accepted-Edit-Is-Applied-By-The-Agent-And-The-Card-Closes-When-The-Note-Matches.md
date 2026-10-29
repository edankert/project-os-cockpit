---
type: "[[task]]"
id: TASK-0770
aliases: ["TASK-0770"]
title: "An accepted edit is applied by the agent, and the card closes when the note matches"
status: backlog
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
tests: []
---

# An accepted edit is applied by the agent, and the card closes when the note matches

Edwin chose that the agent applies an accepted edit, not the cockpit (D5). On Accept, the cockpit sends the agent a prompt to apply the edit, and closes the card once the note's text matches the proposal.

## Definition of Done
- [ ] Accept sends the session that asked, or the next one, a prompt naming the note, the old text and the new text, and asking it to apply them. The cockpit writes nothing into the note's text.
- [ ] The card waits, shown as "accepted, waiting for the edit", until the note contains the new text. Then it closes.
- [ ] Decline writes a Decision record line and leaves the note's text alone.
- [ ] Change sends Edwin's words to the agent as a revised proposal.
- [ ] `tests/test_card_edit.py` covers each line.

## Files it touches
- `src/project_os_cockpit/card_edit.py`: the answer handler.
- `src/project_os_cockpit/server.py`: one call in the file-changed path, only if TASK-0761 gives a kind no way to react to a changed note.
- `tests/test_card_edit.py`.

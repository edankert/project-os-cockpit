---
type: "[[task]]"
id: TASK-0769
aliases: ["TASK-0769"]
title: "A proposed edit is drawn in the note above the bar as a tracked change"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D5 and round 3 scenario 4"]
parent: "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
blocks: ["[[TASK-0770-An-Accepted-Edit-Is-Applied-By-The-Agent-And-The-Card-Closes-When-The-Note-Matches]]"]
related: []
tests: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# A proposed edit is drawn in the note above the bar as a tracked change

A card of kind `edit` carries an agent's proposed change to a note. While the card shows, the note above draws the change as a tracked change: the old text struck, the new text marked. The file on disk does not change.

## Definition of Done
- [x] An `edit` card carries the old text and the new text. Filing is refused when the old text is not in the note.
- [x] With the card showing, the note above draws the old text struck and the new text marked beside it. The note's file is unchanged.
- [x] If the old text is no longer in the note, because it moved or was edited, the card says so and draws nothing. This is the reading built for FEAT-0174 open question 2.
- [x] Python and node tests cover each line.

## Files it touches
- `src/project_os_cockpit/card_edit.py` (new): the kind's filing check, registered through TASK-0761's table.
- `desktop/src/renderer/bar-edit.ts` (new): draws the tracked change once `barMarkPassage` has found the passage.
- `desktop/src/renderer/index.html`: one script tag.
- `desktop/src/renderer/renderer.css`: rules for the struck and marked text.
- `tests/test_card_edit.py` (new), `desktop/tests/bar-edit.test.mjs` (new).
- `cli.py` is not touched if TASK-0763 offers `--json`; otherwise one flag is added there.

## What was built (2026-10-29)

- `card_edit.py` checks a filed card: the old text must be in the note's file exactly once, the new text must differ, and either may come in `payload` or at the card's top level (so `cockpit ask --json` needs no new flag and `cli.py` is untouched). A card whose old text appears twice is refused, because the drawing could not tell which place is meant.
- The card's `payload.state` says where the edit stands: `proposed`, `gone`, `waiting` or `applied`. A note change reaches the kind through a new optional `changed` handler in `cards.register_kind`, called from one bus subscriber in `server.py`. That is how `gone` is set when the old text moves or is edited, and cleared when it comes back.
- `bar-edit.ts` draws the change with the bar's own passage marks: the old text is marked and struck, and the new text is the last mark's generated content. When the bar clears its marks for the next card, the tracked change goes with them. Markdown in the old text is reduced to the text the note shows before it is looked for.
- When the drawn note does not show the old text as written, the bar says so and shows the change in its own line.

## Evidence

- `tests/test_card_edit.py`: filing, the refusals, the `gone` state and its return.
- `desktop/tests/bar-edit.test.mjs`: the three states, the answers each offers, Markdown reduced, and the drawing against a stubbed `barMarkQuote`.
- Checked in a hidden Electron window on the live harness against a sidecar on this code: the old text was struck (`text-decoration-line: line-through`) and the new text drawn after it; the note's file was unchanged.

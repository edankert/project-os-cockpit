---
type: "[[task]]"
id: TASK-0769
aliases: ["TASK-0769"]
title: "A proposed edit is drawn in the note above the bar as a tracked change"
status: backlog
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
tests: []
---

# A proposed edit is drawn in the note above the bar as a tracked change

A card of kind `edit` carries an agent's proposed change to a note. While the card shows, the note above draws the change as a tracked change: the old text struck, the new text marked. The file on disk does not change.

## Definition of Done
- [ ] An `edit` card carries the old text and the new text. Filing is refused when the old text is not in the note.
- [ ] With the card showing, the note above draws the old text struck and the new text marked beside it. The note's file is unchanged.
- [ ] If the old text is no longer in the note, because it moved or was edited, the card says so and draws nothing. This is the reading built for FEAT-0174 open question 2.
- [ ] Python and node tests cover each line.

## Files it touches
- `src/project_os_cockpit/card_edit.py` (new): the kind's filing check, registered through TASK-0761's table.
- `desktop/src/renderer/bar-edit.ts` (new): draws the tracked change once `barMarkPassage` has found the passage.
- `desktop/src/renderer/index.html`: one script tag.
- `desktop/src/renderer/renderer.css`: rules for the struck and marked text.
- `tests/test_card_edit.py` (new), `desktop/tests/bar-edit.test.mjs` (new).
- `cli.py` is not touched if TASK-0763 offers `--json`; otherwise one flag is added there.

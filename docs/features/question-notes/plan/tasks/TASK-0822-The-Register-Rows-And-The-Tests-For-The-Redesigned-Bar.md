---
type: "[[task]]"
id: TASK-0822
aliases: ["TASK-0822"]
title: "The capability register records the redesigned bar, and its tests and acceptance walk are done"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "CLAUDE.md, 'A sibling application tracks this cockpit's capability': every change note that adds or changes capability updates the register in the same commit"
parent: "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
effort: "S"
due: ""
depends: ["[[TASK-0817-Every-Question-On-A-Card-Has-A-Note-Box-And-Picking-An-Option-Stays-On-It]]", "[[TASK-0818-A-Whole-Card-Note-Reaches-The-Agent-And-A-Long-Option-Ends-With-An-Ellipsis]]", "[[TASK-0819-A-Questions-Name-And-Each-Options-Label-And-Description-Reach-The-Bar-Apart]]", "[[TASK-0820-A-Question-Card-Shows-A-Question-List-The-Current-Question-And-What-The-Agent-Receives]]", "[[TASK-0821-The-Quiet-Bar-Says-What-The-Session-Is-On-And-What-Waits-Elsewhere]]"]
blocks: []
related: ["[[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question]]"]
tests: ["[[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question]]"]
---

# The register records the redesigned bar, and its tests and walk are done

Deck, the sibling application, tracks this cockpit's capability through `docs/reference/cockpit-capability-register.md`. The bar's row there (`shell.agents.cards`) and the cards API row change with this feature.

## Definition of Done

- [x] `shell.agents.cards` gains a dated line for each change Edwin can see: the note box, picking stays on the question, the new question card, the quiet bar.
- [x] The cards API has no row of its own, so `shell.agents.cards` says that the bar's cards gain `note_title` and `pictures`, and `shell.agents.claude-plugin` that a part keeps `header`. `options` keeps its shape (no `choices`; TASK-0819's Outcome).
- [x] `cli.ask` or `cli.withdraw`, whichever row covers `cockpit withdraw`, gains a dated line for TASK-0823.
- [x] Each change note for this feature names the register lines it added.
- [x] Every task's tests pass in one run: Python, desktop and plugin suites, with the counts written in FEAT-0184's Verification section.
- [x] An agent pre-walks TST-0115 in a hidden harness window and records the result in the note, without marking it. Edwin's walk stays his.

## Steps

- [x] Write the register lines with each change note, not at the end; this task checks that none was missed.
- [x] Run the three suites in the foreground and record the counts.
- [x] Pre-walk TST-0115.

## Notes

- The register rule is in CLAUDE.md, and the register's own Maintenance section has the command that finds a change with no row.
- Files: `docs/reference/cockpit-capability-register.md`, FEAT-0184's note, TST-0115's note.

## Outcome (2026-11-20)

The register lines and the change note are written, the three suites pass (FEAT-0184's Verification), and the pre-walk is recorded in TST-0115 under "Agent pre-walk". Its two defects and two layout points are fixed. The task stays `doing` until Edwin walks TST-0115, because it lists that check under `tests:`.

---
type: "[[task]]"
id: TASK-0684
aliases: ["TASK-0684"]
title: "The cockpit's segment and its Open in cockpit button leave the line above the Claude prompt"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
parent: "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
effort: "S"
due: ""
depends: ["[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]"]
blocks: []
related: ["[[TASK-0673-The-Cockpits-Facts-Join-The-End-Of-The-Project-Line]]", "[[TASK-0674-Open-In-Cockpit-Brings-The-Cockpit-Forward-On-The-Focus-Item]]", "[[TASK-0675-Cockpit-Needs-And-Cockpit-Release-Answer-In-A-Pane-Without-A-Turn]]"]
tests: ["[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]"]
---

# The cockpit's segment leaves the line above the Claude prompt

**Waits for:** FEAT-0162 open question 2 for the button and the two commands. Removing the segment needs no answer, but lands only with or after TASK-0683, so the facts are never missing from both places.

## Definition of Done
- [x] The cockpit plugin (`desktop/plugin/claude-code/hooks/register.ts`) no longer draws `segment:cockpit` on `AbovePrompt`, and no longer polls `/api/cockpit/line` every 10 seconds for it.
- [x] On the recommended answer to question 2: the Open in cockpit button and its `ui.press` handler on `cockpit:open` are removed; `/cockpit-needs` and `/cockpit-release` stay, with what they read (the line route and `needs-elsewhere.json`).
- [x] *(Not applicable: Edwin kept the commands, FEAT-0162 decision 3.)* If question 2 removes the commands too: the `Pane` render hook, the two `command.register` calls, the line route's only remaining reader and the shell's `needs-elsewhere.json` writer are removed or kept on purpose, with the reason in this note.
- [x] Plugin tests that asserted the segment are removed or turned into tests that it is absent; `claude plugin test .` in `desktop/plugin/claude-code` passes.
- [x] FEAT-0157's acceptance criteria 1 to 4 and 6 are marked retired in its note, naming FEAT-0162; TST-0097 loses steps 1 to 5 and 10 (and is retired whole if the commands go).

## Steps
- [x] Remove the drawing and its poll; keep the code the commands need.
- [x] Update the plugin tests and `line.test.ts`.
- [x] Edit FEAT-0157 and TST-0097 as above.

## Notes
- The project line contract (project-os-dev REFERENCE-PROJECT-LINE-CONTRACT) allows a session with no segment; project-os's plugin then draws its line alone. Nothing upstream changes for this task.
- **Done 2026-10-24.** The plugin's `AbovePrompt` render hook, its 10-second read of the line route, `segmentFacts`, `segmentText`, `joinToLine`, `openUrl`, `workspaceOf` and the `ui.press` handler are gone. What the commands need stays: `lineAnswer`, `readElsewhere`, `needsRows`, `releaseRows` and the `Pane` render hook. `/cockpit-needs` reads the line route once each time it runs.
- **Until TASK-0685, a cockpit terminal still shows project-os's own line** above the prompt, now without the cockpit's part. TASK-0685 hides it.
- `line.test.ts` loses the segment and button tests and gains two: with project-os's line beneath, the line is unchanged, no segment or button is drawn and the line route is never read; with nothing beneath, the plugin draws nothing.

## Verification

- `claude plugin test .` in `desktop/plugin/claude-code` (Claude Code 2.1.310), 2026-10-24: 50 pass, 0 fail. Run as `command claude plugin test .`, because the shell alias adds a flag before `plugin` and the command refuses that. One test failed on the committed code as well; it is fixed separately under [[TASK-0688]].
- Mutation check: adding a read of `/api/cockpit/line` on session start back into the plugin fails "nothing is added to the line, and the line route is not polled"; removing it passes again.


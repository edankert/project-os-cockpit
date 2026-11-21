---
type: "[[task]]"
id: TASK-0838
aliases: ["TASK-0838"]
title: "The project line test for another plugin's segment passes again"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]"]
parent: "[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"
effort: ""
due: ""
depends: []
blocks: []
related: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]"]
tests: ["[[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal]]"]
---

# The project line test for another plugin's segment passes again

One test of the project-os plugin fails on Claude Code 2.1.330: "another plugin's segment beneath is joined to the end of the line". It was found on 2026-11-21 while TASK-0836 was built, and it failed before that work: at the template commit before it (`8dc0bba`) the plugin's suite reports 32 pass and 1 fail. A failing test is fixed whoever broke it (`tools/instructions/QUALITY.md`), so this task fixes it. The work is in `~/Dev/repos/project-os`, because the plugin is owned by the template.

## What the test checks

The project line is the row the project-os plugin draws above the Claude prompt: the focus item, its status, the phase and the validator's counts. Another plugin may draw its own short piece of text in the same place, under a key that starts with `segment:`. The project-os plugin is meant to take such a piece out of what is drawn beneath it and put it at the end of its own line, so one row shows both (`takeSegments` in `tools/adapters/claude-code/plugin/hooks/register.ts`, rule HC-012 in `tools/instructions/HOOKS.md`).

The test draws a second piece, " · 3 need you", and expects the line to end with it. The line it gets ends at "route: hand over long runs", without the piece.

## What is known

- The implementer of TASK-0836 reported that on 2.1.330 the plugin receives what is drawn beneath it as one opaque node, `{"type":"engine","ref":1}`, so `takeSegments` finds no key to match. This is a report and has not been checked.
- This repository's own plugin no longer draws such a piece: `desktop/plugin/claude-code/tests/line.test.ts` asserts that no `segment:cockpit` is drawn. So it is not known whether anything a person sees in a cockpit terminal changed.

## Definition of Done

- [x] **The cause is stated**, with what was run to see it: what the plugin receives from beneath on Claude Code 2.1.330, in the test runner and, if it can be shown, in a real session.
- [x] **The test passes** because the line joins the other plugin's piece again, by whatever the current engine offers for that. `claude plugin test tools/adapters/claude-code/plugin` in project-os reports no failure.
- [x] **If the engine offers no way** to read another plugin's piece, nothing is deleted or weakened. The implementer stops and reports what a person sees in a real terminal when two plugins draw there, and the main session decides what the rule should say.
- [x] **One local commit in project-os**, separate from TASK-0836's. Nothing is pushed.
## Outcome

Fixed on 2026-11-21 in two project-os commits, `0f3176b` and `9589806`, both local and not pushed. The plugin's suite went from 35 pass and 1 fail to 40 pass and 0 fail.

- **The cause** is a change in Claude Code. On 2.1.330 each plugin draws a row of its own above the prompt. What the project-os plugin is handed from beneath its own row is one opaque node, `{"type":"engine","ref":1}`, with no other plugin's drawing in it. A small probe plugin that drew what it received showed this, and the engine's own documentation says the band is one row per plugin.
- **The first fix passed the suite and did not work in a terminal.** It listened to other plugins' rows. In a real session a plugin loaded before project-os draws its row before the project-os hooks run, so the piece stayed a row of its own. The test runner always loads the test's hooks after the plugin's, which is why the suite could not show it. The main session asked for a look in a real terminal before any rollout, and that look found it.
- **The fix that works** reads the band's finished list of rows (the `AbovePromptList` hook), which holds every plugin's row whatever the load order. A row that is one `segment:*` Box made only of Boxes and Texts is left out of the band and drawn at the end of the project line. A piece with a Button keeps its own row, because Claude Code refuses a row that carries a Button another plugin drew.
- **Seen in a real terminal**, in a scratch worktree of project-os, with Haiku: the line alone, drawn once; with a second plugin drawing " · 3 need you", the line ended with that text and no second row was left; with a Button in the piece, the piece stayed in its own row and the line was still drawn.
- **The third box did not come up**: the engine does offer a way, so no test was deleted or weakened. The failing test is unchanged apart from a comment, and four tests were added.
- **Two commits, not one.** The second corrects the first after the look in a real terminal.
- **Where a person sees this.** A cockpit terminal starts with `PROJECT_OS_NO_LINE=1`, so it draws no project line. The change shows in a terminal outside the cockpit, when a second plugin draws such a piece.
- **One side effect of the check.** The agent's first two sessions inherited this terminal's environment, so they loaded the cockpit's own plugin. That plugin sent one request to the running cockpit's sidecar, which refused it with status 409. The later sessions ran with those variables unset.

## Notes

The suite's command is the one [[TST-0120-The-Wrong-Model-Warning-Stays-Quiet-For-A-Model-Chosen-For-The-Terminal|TST-0120]] runs, so that test note cannot be recorded as passing while this test fails.

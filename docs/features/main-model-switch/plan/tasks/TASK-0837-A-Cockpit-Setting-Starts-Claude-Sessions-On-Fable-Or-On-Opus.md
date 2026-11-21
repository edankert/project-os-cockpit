---
type: "[[task]]"
id: TASK-0837
aliases: ["TASK-0837"]
title: "A cockpit setting starts Claude sessions on Fable or on Opus"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
parent: "[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"
effort: ""
due: ""
depends: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]"]
blocks: []
related: ["[[TASK-0824-The-Terminal-Shell-Turns-On-Code-Mode-Unless-You-Turned-It-Off]]", "[[TASK-0687]]", "[[RISK-0020-A-Resumed-Session-Keeps-Its-Saved-Model-Whatever-The-Cockpit-Setting-Says]]", "[[RISK-0021-The-Cockpit-Model-Setting-Also-Reaches-Folders-That-Are-Not-Projects]]", "[[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus]]"]
tests: ["[[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal]]", "[[TST-0122-The-Strip-Above-The-Terminal-Agrees-With-The-Plugin-On-The-Chosen-Model]]"]
---

# A cockpit setting starts Claude sessions on Fable or on Opus

The cockpit's settings get one choice: Fable, Opus, or each project's own setting. The choice reaches the next Claude session in every cockpit terminal, including terminals that were already open, and the strip above the terminal shows no wrong-model warning for the model it chose.

## Definition of Done

- [x] **The setting.** `desktop/src/ipc/app-settings.ts` persists a new value with three states: Fable, Opus, and each project's own setting. The last is the default and changes nothing. An unknown stored value reads as the default.
- [x] **Where it is shown.** The choice sits beside the existing settings rows (`desktop/src/renderer/index.html`, the rows for `setting-external-hook`; `renderer.ts` near `settingExternalHook`), with one line saying what it does.
- [x] **The shell.** The instrumented shell (`desktop/src/ipc/agent-instrument.ts`, the generated zshrc) exports `ANTHROPIC_MODEL=fable` or `ANTHROPIC_MODEL=opus`, and nothing for the default. A value the person set themselves is kept. A `claude` alias of the person's is left alone, as today.
- [x] **Open terminals.** After the setting changes, the next Claude session started in a cockpit terminal that is already open runs the new model. The mechanism is a `precmd` hook that reads one file the app rewrites (feature note, "Choices made inside the design", answer 2); the codex wrapper in the same file, which reads a regenerated file at each launch, is the precedent.
- [x] **Not inherited by mistake.** A cockpit started from a cockpit terminal does not take the cockpit's own `ANTHROPIC_MODEL` for the person's (`desktop/src/ipc/terminal.ts`, `inheritedValue`, as FEAT-0185 did for Code Mode with a marker).
- [x] **The strip.** The warning above the terminal (`src/project_os_cockpit/model_pin.py`, `server.py` near `model_warning`) follows the plugin's new rule: a session on the model the cockpit setting chose shows no warning. The sidecar learns that model from the same file, whose path the app gives it at start (feature note, answer 1).
- [x] **CLAUDE.md**, "Model routing (who does what)": the table has a column per main model, and the text says how to switch.
- [x] **The register.** `docs/reference/cockpit-capability-register.md` gets the setting's row in the same commit as the change note.
- [x] **Tests.** [[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal|TST-0121]] (the setting and the generated shell text) and [[TST-0122-The-Strip-Above-The-Terminal-Agrees-With-The-Plugin-On-The-Chosen-Model|TST-0122]] (the strip's warning) pass, and each new rule is shown to fail when its guard is removed. [[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus|TST-0123]] is at `active`, ready for Edwin's walk.

## Steps

- [x] Read `app-settings.ts` (`AppSettings`, `DEFAULTS`, `loadSettings`, the `settings:set` handler) and the renderer's settings rows.
- [x] Read `agent-instrument.ts` (`zshrc`, the Code Mode block, the codex wrapper and how its file is regenerated) and `terminal.ts` (`inheritedValue`, `cleanTmuxServerEnv`).
- [x] Open questions 1 and 2 are settled: the feature note, "Choices made inside the design", answers 1 and 2.
- [x] Write the setting, the shell text, the strip's rule and the tests; run `.venv/bin/pytest -q` and the desktop suite.
- [x] Rewrite the "Model routing" section; add the register row; write the change note.

## Acceptance checks reopened

- [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]]: with the default or Fable chosen, a new cockpit terminal must still run Fable with no warning.
- [[TST-0094-A-Claude-Session-In-A-Cockpit-Terminal-Reports-Through-The-Plugin|TST-0094]]: the generated shell changes; the plugin must still load.

## Outcome

The setting is in. The settings popover has a row "Claude's model in cockpit terminals" with the options "Each project's own setting" (the default), "Fable" and "Opus". The app writes the choice to a file named `main-model` in its instrument folder. Each cockpit shell reads that file before every command, so a terminal that is already open follows a change at its next command. The strip above the terminal shows no wrong-model warning for the chosen model. The change note is [[CHG-20261121-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]].

- Desktop suite: 551 tests, 551 pass. `.venv/bin/pytest tests/test_model_pin.py -q`: 11 passed. Full Python suite: 2783 passed, 17 skipped.
- A defect found by that run was fixed: a new test removed a shell's home folder before the shell had exited, and failed with ENOTEMPTY in 2 runs of 4. After the fix the file passed 20 runs of 20.
- Not yet done by anyone: seeing the row in the running app, and starting a real Claude session from a cockpit terminal after switching. That is Edwin's walk, [[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus|TST-0123]]. The running app shows the row after its next start, and a terminal opened before this build needs one new shell.
- [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]] and [[TST-0094-A-Claude-Session-In-A-Cockpit-Terminal-Reports-Through-The-Plugin|TST-0094]] stay reopened for Edwin.

## Notes

`ANTHROPIC_MODEL` beats the project's pin (feature note, point 1), so with Fable or Opus chosen, every project's pin is overridden in cockpit terminals. That is the intent. It also reaches folders that are not projects ([[RISK-0021-The-Cockpit-Model-Setting-Also-Reaches-Folders-That-Are-Not-Projects|RISK-0021]]), and a resumed session ignores it ([[RISK-0020-A-Resumed-Session-Keeps-Its-Saved-Model-Whatever-The-Cockpit-Setting-Says|RISK-0020]]).

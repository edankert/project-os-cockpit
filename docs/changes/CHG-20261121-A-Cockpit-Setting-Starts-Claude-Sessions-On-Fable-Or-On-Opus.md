---
type: "[[change]]"
id: CHG-20261121-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus
title: "A cockpit setting starts the Claude sessions in every cockpit terminal on Fable or on Opus, and the strip above the terminal agrees"
status: merged
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
commit: ""
pr: ""
impacts: ["desktop/src/ipc/app-settings.ts", "desktop/src/ipc/agent-instrument.ts", "desktop/src/ipc/sidecar.ts", "desktop/src/ipc/terminal.ts", "desktop/src/renderer/index.html", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "src/project_os_cockpit/model_pin.py", "src/project_os_cockpit/server.py", "CLAUDE.md", "docs/reference/cockpit-capability-register.md"]
platforms: []
issues: []
features: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261121-A-Sub-Agents-Model-Follows-The-Model-Of-The-Main-Session]]", "[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]", "[[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal]]", "[[TST-0122-The-Strip-Above-The-Terminal-Agrees-With-The-Plugin-On-The-Chosen-Model]]", "[[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus]]", "[[RISK-0020-A-Resumed-Session-Keeps-Its-Saved-Model-Whatever-The-Cockpit-Setting-Says]]", "[[RISK-0021-The-Cockpit-Model-Setting-Also-Reaches-Folders-That-Are-Not-Projects]]"]
---

# A cockpit setting starts Claude sessions on Fable or on Opus

## Summary

You can now choose, in the cockpit's settings, which model the next Claude session in a cockpit terminal starts on: Fable, Opus, or each project's own setting. The choice also reaches terminals that are already open. The strip above the terminal shows no wrong-model warning for the model you chose. This is the cockpit half of FEAT-0187. The other half, which gives the implementer sub-agent a model that fits the main session, has its own note: [[CHG-20261121-A-Sub-Agents-Model-Follows-The-Model-Of-The-Main-Session]].

## What changed

- **The setting.** The settings popover has a row "Claude's model in cockpit terminals" with the options "Each project's own setting", "Fable" and "Opus". The description reads: "The next Claude session in every cockpit terminal starts on this model, also in a terminal that is already open. An ANTHROPIC_MODEL you set yourself is kept." After a change, a status line says which model new sessions start on and that a resumed session keeps the model it was saved with. The app stores the choice as `mainModel` with the values `project` (the default), `fable` and `opus`. A stored value that is missing or unknown reads as `project`, and an unknown value from the window is refused and changes nothing (`desktop/src/ipc/app-settings.ts`, `renderer/index.html`, `renderer.ts`, `renderer.css`).
- **How the choice travels.** The app writes one file, `main-model`, in its instrument folder (`<userData>/instrument/main-model`). It holds `fable`, `opus` or nothing. The app writes it through a temporary file and a rename, at every launch and at every change. With the default chosen and no file yet, it writes nothing (`writeMainModel`, `mainModelFile` and `mainModelEnv` in `desktop/src/ipc/agent-instrument.ts`).
- **The shell.** The generated `.zshrc` defines a function, `_cockpit_main_model`, and registers it once on both `preexec` (before each command) and `precmd` (before each prompt). It also runs it once when the shell starts. It reads the file with shell builtins, so no other program starts. It exports `ANTHROPIC_MODEL` together with a marker variable, `COCKPIT_ANTHROPIC_MODEL`, holding the same value, or it unsets both for the default. An `ANTHROPIC_MODEL` with no matching marker is yours and is never touched, including one you typed by hand after the cockpit exported its own. A `claude` alias of yours is left alone. `COCKPIT_NO_INSTRUMENT=1` switches all of it off. Both hooks are needed: with `precmd` alone, a change made while a terminal sat at its prompt reached only the command after the next.
- **Not inherited by mistake.** A cockpit started from a cockpit terminal must not take the first cockpit's `ANTHROPIC_MODEL` for yours. `inheritedValue` in `desktop/src/ipc/terminal.ts` drops an inherited `ANTHROPIC_MODEL` only when the marker holds the same value, and always drops the marker. A value you set yourself is kept. `cleanEnv` and `cleanTmuxServerEnv` use it.
- **The strip above the terminal.** The app starts each sidecar with `COCKPIT_MAIN_MODEL_FILE` naming that file (`desktop/src/ipc/sidecar.ts`). `model_pin.py` gains `chosen_model(path)` and a `chosen` parameter on `warning()`, and `server.py` reads the variable and passes the chosen model. A session on the chosen model has no `model_warning` in the state answer. A sidecar you start by hand has no such variable and warns as before.
- **`CLAUDE.md`.** The section "Model routing (who does what)" now has a column per main model, a paragraph on how to switch, the Opus measurement and the hook's new behaviour.

## What you may notice

- The setting overrides every project's own pin in cockpit terminals. That is its purpose.
- It also reaches folders that are not project-os projects ([[RISK-0021-The-Cockpit-Model-Setting-Also-Reaches-Folders-That-Are-Not-Projects|RISK-0021]]).
- A session that is running keeps its model, and so does one you resume ([[RISK-0020-A-Resumed-Session-Keeps-Its-Saved-Model-Whatever-The-Cockpit-Setting-Says|RISK-0020]]). Only the next new session follows the setting.
- With Opus chosen, no Fable is used. The implementer, the closer and the scout run on Sonnet 5.5, and the planner and the independent reviewer run on Opus 5.5 (see the other change note).
- Opus does not always hand the programming over by itself. In the measurement it did so in one run of three when it was not told to ([[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]).
- The strip may warn where the plugin does not, because the sidecar cannot see an `ANTHROPIC_MODEL` you exported yourself. This limit is accepted.
- If you type `export ANTHROPIC_MODEL=opus` yourself while the setting is Opus, the shell cannot tell your value from the cockpit's own, so the next change of the setting replaces it. Any other value you set is kept, also an empty one. This limit is accepted.
- The strip stays quiet for every session on the chosen model, also one started in a terminal outside the cockpit, where the setting does not apply. The project line in that terminal still warns. The cause is the same as two bullets up: the sidecar does not see a session's environment.
- A terminal opened before this build has no `_cockpit_main_model` function and needs one new shell. The running cockpit app shows the new row after its next start. Nothing was restarted.

## Impact

- **Capability register.** `docs/reference/cockpit-capability-register.md` has dated lines on `shell.terminal`, `shell.settings` and `api.read.state`, and a line in the dated list at the end saying what Deck needs to do.
- **Settings file.** One new stored key, `mainModel`, in the app's settings. An older file without it reads as the default.
- **Files the app writes.** One new file, `main-model`, in the instrument folder.
- **Environment.** Two new variables: `COCKPIT_MAIN_MODEL_FILE` for the sidecar, and `COCKPIT_ANTHROPIC_MODEL`, the marker, in cockpit shells. Both are internal.
- **Test stand-ins.** `app-settings.ts` and `sidecar.ts` now import from `agent-instrument.ts`, so the stand-ins in `desktop/tests/external-hook-root.test.mjs`, `live-sessions.test.mjs` and `shell-secret.test.mjs` each gained one line.

## Verification

- [[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal|TST-0121]]: the desktop suite, `cd desktop && npm run build && COCKPIT_DESKTOP_PYTHON=<repo>/.venv/bin/python node --test-timeout 20000 --test tests/*.test.mjs`: 551 tests, 551 pass, 0 fail. The new file `desktop/tests/main-model.test.mjs` has 7 tests. One case was added to each of `terminal-inherited-env.test.mjs` and `shell-secret.test.mjs` (the second starts the real sidecar).
- [[TST-0122-The-Strip-Above-The-Terminal-Agrees-With-The-Plugin-On-The-Chosen-Model|TST-0122]]: `.venv/bin/pytest tests/test_model_pin.py -q`: 11 passed, 4 of them new. After the sync to template commit 9589806 the plugin's own cases were run again and passed. The full Python suite, `.venv/bin/pytest -q`: 2783 passed, 17 skipped.
- A defect in the new test file was found and fixed. It removed a shell's home folder before the shell had exited, so under load the removal failed with ENOTEMPTY and the test "a shell that is already open follows a change of the setting at its next command" failed in 2 runs of 4. The test now waits for the shell to exit, and the file passed 20 runs of 20 while the full Python suite ran beside it.
- Each new rule was shown to fail when its guard is removed; the Adequacy sections of TST-0121 and TST-0122 record this.
- After the independent review (TASK-0839): an `ANTHROPIC_MODEL` you exported as an empty value was replaced by the cockpit's choice, because an unset marker also reads as empty. The shell function now checks that the marker is set before it compares. The test "an ANTHROPIC_MODEL from the person's zshrc is kept, and so is one typed after the cockpit's" has a case for it and fails with the old comparison. Run again afterwards: the desktop suite 551 pass, 0 fail; the full Python suite 2783 passed, 17 skipped; `bash tools/scripts/test-handover.sh` 98 assertions, 0 failures; the plugin's tests 40 pass, 0 fail.
- **Not verified by anyone yet:** the row in the running app, and a real Claude session started from a cockpit terminal after switching. That is your walk, [[TST-0123-Switching-To-Opus-Puts-The-Implementer-On-Sonnet-And-Switching-Back-Puts-It-On-Opus|TST-0123]]. TST-0116 and TST-0094 are reopened for you as well, because the generated shell changed.

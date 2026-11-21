---
type: "[[test]]"
id: TST-0121
aliases: ["TST-0121"]
title: "The main-model setting is stored, and every cockpit terminal's shell exports the chosen model to the next Claude session"
status: active
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: unit
entrypoint: "cd desktop && npm run build && node --test tests/main-model.test.mjs tests/terminal-inherited-env.test.mjs"
path: "desktop/tests/main-model.test.mjs"
command: "cd desktop && npm run build && node --test tests/main-model.test.mjs tests/terminal-inherited-env.test.mjs"
covers: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
issues: []
tasks: ["[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
---

# The main-model setting reaches the shell of every cockpit terminal

## Purpose

This test proves the cockpit half of the switch: the setting is stored with its three values, and the shell the cockpit generates for its terminals hands the chosen model to the next Claude session, without overriding the person's own choice.

## Procedure

- **The setting:** the default is each project's own setting; Fable and Opus are stored and read back; an unknown stored value reads as the default.
- **The shell text:** with Fable or Opus chosen, the generated shell gives a Claude session started from it `ANTHROPIC_MODEL=fable` or `opus`; with the default it gives none.
- **The person's value is kept:** an `ANTHROPIC_MODEL` already set in the person's own zshrc is not replaced.
- **An open terminal:** after the setting changes, the next session started in a shell generated before the change gets the new value (by the mechanism chosen in the feature note, open question 2).
- **A claude alias of the person's** is not removed.
- **Not inherited:** `inheritedValue` drops an `ANTHROPIC_MODEL` that a cockpit shell supplied, and keeps one the person set (`terminal-inherited-env.test.mjs`).

## Expected results

- Every case passes and the command exits 0.

## Adequacy (who verifies this test?)

Each guard below was removed from the source, the desktop was rebuilt, and the named test failed; the guard was then restored and the suite passed again (2026-11-21, TASK-0837). The tests are in `desktop/tests/main-model.test.mjs` unless another file is named.

- **An empty value the person set is kept (TASK-0839).** Putting back the first comparison, `$ANTHROPIC_MODEL != "${COCKPIT_ANTHROPIC_MODEL-}"`, in which an unset marker reads as empty, failed the same test as the next bullet: 6 pass, 1 fail.
- **The person's value is kept.** Removing the `if [[ -n ${ANTHROPIC_MODEL+set} && ( -z ${COCKPIT_ANTHROPIC_MODEL+set} || $ANTHROPIC_MODEL != "$COCKPIT_ANTHROPIC_MODEL" ) ]] … return 0` branch from `_cockpit_main_model` (`agent-instrument.ts`, `mainModelBlock`) failed "an ANTHROPIC_MODEL from the person's zshrc is kept, and so is one typed after the cockpit's".
- **An open terminal follows a change.** Removing the line that adds the function to `preexec_functions`, and keeping the `precmd` one, failed "a shell that is already open follows a change of the setting at its next command". The `precmd` hook alone runs before the prompt, so a change made while the prompt waits reached only the command after next. Removing both lines failed that test and two others.
- **The hook is added once.** Replacing the two `(( ${…[(Ie)_cockpit_main_model]} )) ||` checks with plain appends failed "the hook is registered once, runs no other program, and survives a missing, empty or unreadable file" (the zshrc sourced twice gave the function twice).
- **A missing or unreadable file is harmless.** Removing the `[[ -f … && -r … ]]` check and the `2>/dev/null` around the `read` failed the same test: the folder and unreadable cases printed errors from zsh.
- **Not inherited by mistake.** Removing the `ANTHROPIC_MODEL` line from `inheritedValue` (`terminal.ts`) failed "an ANTHROPIC_MODEL a cockpit shell exported is dropped, with its marker; the person's own is kept (FEAT-0187)" in `terminal-inherited-env.test.mjs`. Removing the line that drops the marker `COCKPIT_ANTHROPIC_MODEL` failed the same test.
- **An unknown stored value reads as the default.** Removing the `isMainModel` check in `loadSettings` (`app-settings.ts`) failed "the setting is each project's own by default, stores Fable and Opus, and reads an unknown value as the default".
- **The kill switch.** Removing the `instrumentationDisabled()` check from `writeMainModel` failed "the kill switch: no hook, no export, and the setting writes no file".
- **The sidecar is told the path.** Removing `...mainModelEnv()` from the sidecar's spawn environment (`sidecar.ts`) failed "a spawned sidecar is told where the chosen model is written, and the strip follows that file (FEAT-0187)" in `shell-secret.test.mjs`, which starts the real Python sidecar. That test is outside this note's `command:`; TST-0122 covers the strip's rule itself.

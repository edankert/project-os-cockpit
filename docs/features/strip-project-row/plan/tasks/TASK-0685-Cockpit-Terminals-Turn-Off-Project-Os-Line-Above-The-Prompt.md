---
type: "[[task]]"
id: TASK-0685
aliases: ["TASK-0685"]
title: "Terminals the cockpit starts turn off project-os's line above the Claude prompt, through a switch project-os names"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]", "Edwin 2026-10-24: 'hide the whole line in cockpit terminals'"]
parent: "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
effort: "S"
due: ""
depends: ["[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]"]
blocks: []
related: ["[[project-os-dev#FEAT-0041-Project-Os-Mod]]", "[[project-os-dev#REFERENCE-PROJECT-LINE-CONTRACT]]", "[[RISK-0004-Hook-Injection-Surface]]"]
tests: ["[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]"]
---

# Cockpit terminals turn off project-os's line

Edwin decided on 2026-10-24 that the whole project line is hidden in cockpit terminals ("hide the whole line in cockpit terminals"). FEAT-0162 decision 2 says how: project-os gains a switch that it names, and the cockpit's shell sets it.

**Waits for:** an upstream task in project-os-dev, not yet filed, and the template sync that brings it here. Lands with or after TASK-0683, so the facts are in the strip before they leave the terminal.

## Definition of Done
- [x] Upstream, project-os's plugin reads a documented environment variable. When it is set, the plugin draws no project line. It still draws the wrong-model warning row, still leaves the close-out marker (HC-006), and still runs `ci-status.py --max-age 300` between turns. The variable's name is project-os's and does not mention the cockpit.
- [x] Upstream, the project line contract and `tools/adapters/claude-code/ADAPTER.md` ("The project line") describe the switch. A segment drawn by another plugin is then drawn alone, as when project-os is not loaded; after TASK-0684 the cockpit draws none.
- [x] This repo is synced to the template release that carries it.
- [x] The shell sets the variable in every terminal it starts, in the generated environment (`desktop/src/ipc/agent-instrument.ts`). It is set even with `COCKPIT_NO_INSTRUMENT`, because the strip still shows the project row then. Record the reason in Notes if that turns out wrong.
- [x] In a cockpit terminal, Claude shows no project line, and a session on the wrong model still shows the warning row. In a plain terminal, the line is unchanged.
- [x] [[RISK-0004-Hook-Injection-Surface|RISK-0004]] lists the variable among what the shell sets in a terminal's environment.
- [x] A shell test asserts the variable is in the generated environment.

## Steps
- [x] File the upstream task in project-os-dev under FEAT-0041, quoting Edwin's decision. It changes project-os's plugin, its tests, ADAPTER.md and the contract note.
- [x] After the upstream release, run `tools/scripts/sync-project-os.sh ../project-os`.
- [x] Set the variable in the shell, add the test, update RISK-0004.

## Notes
- **The way not chosen.** The cockpit plugin's outer `ui.render` hook could rebuild the tree without the Box keyed `project-os:line`, keeping the unkeyed warning Text. That needs no upstream work. But it holds only while the cockpit plugin is the outer hook, an order seen once on 2026-10-14 (Claude Code 2.1.300) and left open by Claude Code's declarations. If the order flips, the line comes back with no test failing. Edwin may still choose it as a stopgap while the upstream change is pending. If he does, write a plugin test for the drop, and a TST-0098 step that checks the line is gone after `/plugin` reload as well as after a restart.
- **Done 2026-10-24.** The variable is `PROJECT_OS_NO_LINE`; any non-empty value turns the line off. Upstream: project-os `3e12a76` changes the plugin, its tests (33 pass) and ADAPTER.md ("What the plugin does", and rule 10 of "The project line"); project-os-dev TASK-0220 records it. The contract note in project-os-dev is history since 2026-10-14 and was not changed.
- **project-os-dev TASK-0220 is written but not committed.** That repo's validator fails on 19 waivers that expired on 2026-10-23 (FEAT-0010 to FEAT-0017, TASK-0041 to TASK-0052), none touched here, so its pre-commit hook refuses any commit until Edwin renews or settles them.
- **Synced** to project-os `3e12a76`. The sync also brought the pre-push budget work (project-os `ad7b307`, `608b586`). `tools/adapters/codex/ADAPTER.md` stays locally diverged, as before.
- **The variable is set in `spawnPty`**, not in `ensureInstrumentation`, so it reaches a terminal with instrumentation off or a shell other than zsh. It goes to the new tmux session with `-e`, like the instrumentation variables. A tmux session created before keeps the line until it ends; Edwin's open terminals therefore keep it until each is closed and reopened, after an app restart.

## Verification

- `node --test tests/*.test.mjs` in `desktop/` after `npm run build`: 235 pass. Removing the variable from the built `terminal.js` fails the new test.
- Live, Claude Code 2.1.310, in a private tmux server with cockpit reporting off: with `PROJECT_OS_NO_LINE=1`, no line above the prompt; with it empty, `TASK-0684 done · PHASE-046 · 0 validator errors · 11 review-stale · route: nothing in flight · CI ✗ link-check 65c6de9`; with it set and `--model claude-sonnet-5-5`, the warning "This session runs claude-sonnet-5-5; this repo pins opus" alone. The scratch server was stopped afterwards.
- Not yet seen in a terminal the cockpit app started: that needs the app restarted, which is Edwin's call. TST-0098 covers it.


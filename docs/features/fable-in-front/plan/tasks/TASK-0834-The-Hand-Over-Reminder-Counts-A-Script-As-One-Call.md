---
type: "[[task]]"
id: TASK-0834
aliases: ["TASK-0834"]
title: "The hand-over reminder counts a Code Mode script as one call, not every call inside it"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[REFERENCE-MODEL-ROUTING-RERUN-20261120]]"]
parent: "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
effort: ""
due: ""
depends: ["[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]"]
blocks: []
related: ["[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"]
tests: ["[[TST-0118-The-Hand-Over-Hooks-The-Hint-And-The-Generated-Agents-Behave-As-HOOKS-Md-States]]"]
---

# The hand-over reminder counts a script as one call

## What is wrong

The reminder to hand over appears far too often in a cockpit terminal. In the re-run of the benchmark ([[REFERENCE-MODEL-ROUTING-RERUN-20261120]]) it first appeared 12 seconds into the large task. On the small read-only task it appeared 14 times in about 90 seconds, four of them within 2.3 seconds. A line that repeats like that is ignored, and each copy is paid for on every later request.

The cause: cockpit terminals run Claude in Code Mode ([[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode|FEAT-0185]]). There the model sends one script, and the script makes many tool calls. The reminder hook (`handover-reminder.sh`, HC-013) runs after each of those inner calls and counts every one. One script that reads 130 notes therefore counts as 130 calls, although the model was asked only once. What costs money is each request to the model, because each one re-reads the whole conversation. So the script is the thing to count.

Read from the re-run's two transcripts on 2026-11-20: a call made inside a script reaches the hook with a `tool_use_id` that starts `repl_`. The script itself reaches the hook as tool `REPL` with an ordinary id starting `toolu_`.

## Definition of Done
- [x] The hook does not count a call whose `tool_use_id` starts `repl_`. The script that made it is counted once, as tool `REPL`.
- [x] The hook does not count the `Poll` tool, which only waits for a script's output.
- [x] With Code Mode off nothing changes: every direct tool call still counts, and the reminder still appears at 15, 45 and 75.
- [x] `bash tools/scripts/test-handover.sh` has a case for each of the first two lines, and each case fails when its guard is removed.
- [x] `tools/instructions/HOOKS.md` (HC-013) says what is counted.
- [x] The change is made in `~/Dev/repos/project-os` and reaches this repository and the seven synced fleet repositories by the template sync.
- [x] `CLAUDE.md` here and the change note of 2026-11-20 say what is counted.

## Outcome

Done on 2026-11-20 in project-os commit `8dc0bba`, and synced here.

- The hook skips a call whose `tool_use_id` starts `repl_`, and skips `Poll`. A script, which reaches the hook as tool `REPL`, is counted once.
- `bash tools/scripts/test-handover.sh`: 54 assertions, 0 failures, in project-os and here. Four are new. With the `repl_` guard removed two of them fail, and with `Poll` counted again two fail.
- The evidence for the id prefix is the two re-run transcripts. In the small task's transcript the first reminder is attached to a `REPL` call with a `toolu_` id, and the later ones to `Read` calls with `repl_` ids.
- `HOOKS.md` (HC-013), `CLAUDE.md` and the change note say what is counted.
- Seen in the session that made the change, which runs in Code Mode: the hook's count for the turn stood at 432 before a script, the script made about eight calls, and the count was still 432 when the script ended. The script itself then took it to 433. A running session uses the changed hook at once, because the hook file is read on every call.

## Notes
The reminder's wording and its numbers (15, then every 30) stay. In Code Mode 15 now means 15 scripts, which is the same amount of asking the model as 15 direct calls without it.

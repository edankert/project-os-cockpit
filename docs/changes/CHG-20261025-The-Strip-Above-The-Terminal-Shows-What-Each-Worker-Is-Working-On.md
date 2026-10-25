---
type: "[[change]]"
id: CHG-20261025-The-Strip-Above-The-Terminal-Shows-What-Each-Worker-Is-Working-On
title: "The strip above the terminal shows the item the session works on as a phase, feature and task trail, and one row per worker naming the tickets it reads, writes and creates"
status: merged
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]", "[[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]]", "[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]", "[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]", "[[TASK-0693-The-Now-Bands-Promises-Are-Proved-And-The-Register-Updated]]"]
commit: "e835f15"
pr: ""
impacts: ["src/project_os_cockpit/agent_hooks.py", "src/project_os_cockpit/now_trail.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/now-band.ts", "desktop/src/renderer/project-row.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]", "[[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model]]", "[[TASK-0689-A-Session-Says-Which-Agents-It-Has-Running-And-What-It-Is-Running]]", "[[project-os-deck#DES-0007]]"]
---

# The strip above the terminal shows what each worker is working on

## Summary

The two rows above the cockpit's terminal are now one band. Its first line reads `PHASE-046 active ▸ FEAT-0163 The strip… doing ▸ TASK-0692 The strip above the… backlog`: the item the main session is working on, with its feature and phase. Under it is one row for the main session and one for each agent it runs. Each row names the tickets that worker read, wrote and created, as it happens, for example `planner  wrote TASK-0694 · read FEAT-0164  in PHASE-016`. Before, the strip said `working — Bash` and `2 independent-reviewer`, and the row above it repeated counts the window already shows. Edwin asked for this on 2026-10-25 ("I would like to see exactly what the agent is actually working on").

## What changed

- **Line 1, the trail.** It shows the phase, then the feature and the task, or the phase and the issue, each with its ID, title and status. Each opens its note. It names the ticket the main session last wrote or created during its current prompt that is not finished. If there is none, it names the ticket the session last wrote, and with no session it names the snapshot's focus item. Reads, agents' edits and change notes never move it. When the session works off the focus item, a dim `focus is TASK-0690 ↗` tag follows the trail and opens the focus item.
- **Line 1, the test run and CI.** They stay at the right-hand end, as FEAT-0162 drew them.
- **The worker rows.** There are at most four. The main row shows the state dot, `main · claude`, the tickets it created, wrote and read (newest first), the `undocumented` chip and the queue button. It names no call, because the terminal below shows that call. An agent's row shows its kind, its tickets, `in PHASE-016` when all its tickets are in another phase or feature, and the call it runs now. A file path in that call is shortened to the file's name. An agent that stops stays a minute, marked `done`. A fifth worker turns the last row into `+N more`, which opens the ▾ panel; the panel lists every worker.
- **Gone from the strip,** because the window already shows each of them: the last prompt (the terminal), the state words (the rail dot and Needs you), the wrong-model warning (project-os's warning row in the terminal), the validator and review-stale counts (the rail badge and the right pane), the needs-you counts here and in other projects (the top bar and the left pane), the uncommitted and unpushed counts (the left pane), the routing hint (meant for the model), the in-flight boxes (the main row's tickets) and the agent-kind chip (the agent rows).
- **The ▾ panel** now starts with the context %, weight, cache and cost meters.
- **The sidecar.** `/api/cockpit/sessions` and `/api/cockpit/state` carry `tickets` on the session and on each agent, and `agents_done` for agents that stopped in the last minute. A ticket is `{id, rel, first, last, read, write, create}`, each of the last three `{first, last, count}` or absent. `/api/cockpit/state` also serves `now`, the trail: `{source, item, parent, phase, is_focus, focus, agents}`. On that route each ticket also carries its `title` and `status`. Every field the routes served before keeps its meaning.

## What a person notices

- The band names the work, not the tool. While Claude edits a task, line 1 names that task with its feature and phase, and the main row says `wrote TASK-…`.
- A review agent's row shows what it is reading, and a planner's shows the note it created. An agent that works on another phase says so.
- The band is taller while agents run: 46 px for the main session alone, 114 px with four rows, against 50 px for the old two rows.
- In a narrow window the phase title goes first, then the feature title, then the focus tag, then the item's title. The test run and CI never go.

## Limits

- **A read through the shell is not seen.** `cat`, `rg` or `sed` on a note does not list it as read; only the Read and NotebookRead tools do.
- **The wrong-model warning is no longer in the strip.** This reverses [[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model|TASK-0687]]'s strip warning. Project-os's warning row in the terminal still shows it, and the sidecar still serves `model_warning`, so Deck and the `cockpit` CLI keep it.
- **The rate-limit pip** was not moved into the panel. It left the strip in FEAT-0035 for the left pane's account budget block.
- **The project-row route still answers** the focus item, the validator, needs-you and routing facts. Nothing in the cockpit draws them now. The `needs:others` IPC channel is likewise still served and no longer read.
- **No live agent was watched.** The rows were seen against a scripted session posted to a scratch sidecar. [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]] is the walk on a real session.

## Verification

- `pytest`: 2345 passed, 13 skipped. New: `tests/test_session_tickets.py` (13) and `tests/test_now_trail.py` (13).
- `node --test tests/*.test.mjs` after `npm run build`: 246 pass. New: `now-band.test.mjs` (11). Rewritten: `project-row.test.mjs`. Removed with the code they tested: `model-warning.test.mjs` and `session-agents.test.mjs`.
- Mutations, each caught: six in the sidecar's ticket tracking, seven in the Now item's choice, eight in the band's rows.
- Seen in a separate Electron instance, light and dark, at 760, 1100, 1400 and 1800 px, against a scratch sidecar on a copy of these docs, with a scripted session of four agents and then six. Edwin's window was not touched.

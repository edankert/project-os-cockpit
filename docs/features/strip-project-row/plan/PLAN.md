---
type: "[[plan]]"
title: "Delivery plan: the project's state, a test run and CI in the strip above the cockpit's terminal, and off the line above the Claude prompt"
status: draft
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]", "Edwin 2026-10-24, quoted in the feature note"]
implements: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
related: ["[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]", "[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]", "[[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run]]", "[[project-os-dev#REFERENCE-PROJECT-LINE-CONTRACT]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the project row in the agent strip

The agent strip above the cockpit's terminal gets a second row, the project row, that shows where the project stands, how far a test run has got and whether CI is still running. The whole project line stops drawing in cockpit terminals (Edwin, 2026-10-24: "hide the whole line in cockpit terminals"). The cockpit's segment is removed here, and project-os's half is turned off through a switch project-os adds upstream and the shell sets. The work is six tasks here and one upstream.

## What waits for Edwin

Question 1 is answered (FEAT-0162, decision 1). The tasks are written with the recommended answers to questions 2 and 3; each task says which answer it needs.

| Task | Can start now? | Waits for |
| --- | --- | --- |
| [[TASK-0682-The-Sidecar-Answers-What-The-Strips-Project-Row-Needs-In-One-Request\|TASK-0682]] the sidecar route | yes, apart from the field list | question 3 fixes which fields the route carries |
| [[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row\|TASK-0683]] the project row | after TASK-0682 | question 3 |
| [[TASK-0684-The-Cockpits-Segment-Leaves-The-Line-Above-The-Claude-Prompt\|TASK-0684]] the segment leaves the line | its first half, yes | question 2 for the button and the commands |
| [[TASK-0685-Cockpit-Terminals-Turn-Off-Project-Os-Line-Above-The-Prompt\|TASK-0685]] the shell turns project-os's line off | no | the upstream task and a template sync |
| [[TASK-0687-The-Strip-Names-A-Session-On-The-Wrong-Model\|TASK-0687]] the wrong-model warning in the strip | yes | nothing |
| [[TASK-0686-The-Project-Rows-Promises-Are-Proved-And-The-Register-Updated\|TASK-0686]] proof, register, change note | last | all of the above |

## Delivery sequence

1. **TASK-0682**: `GET /api/cockpit/project-row`, loopback only, one answer with every fact the row shows, each worded by the sidecar so the renderer only places text (the pattern `test_runs.py` set for the Tests page).
2. **TASK-0683**: the second row in `#agent-strip`, shown whenever a workspace is open; the session row keeps its current rule. Redraws on the sidecar's existing events (`cockpit:test-run`, validation and snapshot changes) and on a short tick while a run or CI is running. The other projects' count comes from the main process over IPC.
3. **TASK-0684**: lands in the same release as TASK-0683, never before it, so the facts are never missing from both places. The plugin stops drawing `segment:cockpit`; the button and its `ui.press` handler go if question 2 says so.
4. **Upstream, project-os-dev (not yet filed)**: a project-os environment variable that turns off its line but keeps the wrong-model warning row, the close-out marker and the background `ci-status.py` refresh; documented in `tools/adapters/claude-code/ADAPTER.md` and the project line contract. Then `tools/scripts/sync-project-os.sh ../project-os` here.
5. **TASK-0685**: the shell sets that variable in the terminals it starts; RISK-0004 lists it.
   **TASK-0687**, at any time: the session's model reaches the sidecar and the strip warns when it is not the pin.
6. **TASK-0686**: guarantee tests, register rows, change note, TST-0098 ready; FEAT-0157's note and TST-0097 narrowed to what is left of it.
7. **Edwin walks** [[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI|TST-0098]] and what is left of TST-0097. Then the independent review.

## Capability register

Expected rows, each updated in the commit of the change note that lands it (CLAUDE.md, "A sibling application tracks this cockpit's capability"):

| key | new or changed | what it records | task |
| --- | --- | --- | --- |
| `shell.agents.strip` | changed | The strip shows whenever a workspace is open and has a project row: focus item, needs-you counts, test run, CI, routing hint. | TASK-0683 |
| `api.read.project-row` | new | `GET /api/cockpit/project-row`, loopback only. | TASK-0682 |
| `shell.agents.project-line` | retired | The cockpit's segment on the line above the Claude prompt. | TASK-0684 |
| `shell.agents.open-in-cockpit` | retired, if question 2 says so | The line's Open in cockpit button. | TASK-0684 |
| `shell.agents.prompt-commands` | unchanged, or retired if question 2 says so | `/cockpit-needs`, `/cockpit-release`. | TASK-0684 |
| `shell.agents.claude-plugin` | changed | The plugin no longer draws on the line and posts the session's model; the shell turns project-os's line off in its terminals. | TASK-0684, TASK-0685, TASK-0687 |

Deck reads the same sidecar, so `api.read.project-row` is the row it can adopt.

## Dependencies

- **Soft:** [[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run|FEAT-0161]] (doing, built): the readers of the two run files.
- **Soft:** [[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt|FEAT-0157]] (doing, built): the line route and the shell's count of the other projects.
- **Hard, across repositories:** a project-os-dev task for the line switch, then a template sync. **This is a dependency outside this repository and outside this phase's own tasks; the phase cannot finish TASK-0685 without it.**
- No later phase is needed.

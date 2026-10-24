---
type: "[[task]]"
id: TASK-0683
aliases: ["TASK-0683"]
title: "The strip above the terminal grows a project row that shows whenever a workspace is open"
status: backlog
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
parent: "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
effort: "M"
due: ""
depends: ["[[TASK-0682-The-Sidecar-Answers-What-The-Strips-Project-Row-Needs-In-One-Request]]"]
blocks: ["[[TASK-0684-The-Cockpits-Segment-Leaves-The-Line-Above-The-Claude-Prompt]]"]
related: ["[[TASK-0671-The-Shell-Keeps-A-File-Saying-What-Needs-You-In-The-Other-Projects]]"]
tests: ["[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]"]
---

# The strip above the terminal grows a project row

**Waits for:** FEAT-0162 open question 3 (what the row shows and whether it shows with no session). Written to the recommended answer.

## Definition of Done
- [ ] `#agent-strip` has two rows. The session row is today's row and keeps its current rule: shown while a session is live or dispatches are queued. The project row shows whenever a workspace is open.
- [ ] The project row shows, left to right, what FEAT-0162 question 3 settles; on the recommended answer: focus item with status and phase, validator errors and review-stale (each left out at zero), `N need you` and `M in other projects`, the test run, CI, and the routing hint dimmed.
- [ ] `N needs you` for one and `N need you` for more; `M in other projects` only above zero and `M+` when a project could not be read or is older than a day. Neither is ever 0.
- [ ] The other projects' count comes from the main process over IPC, computed by the function the draft home window uses (`desktop/src/ipc/home-window.ts`), not from `needs-elsewhere.json`.
- [ ] The row redraws on `cockpit:test-run`, on validation and snapshot changes, on a tick of a few seconds while a run or a CI workflow is running, and on workspace switch. Only the row is redrawn.
- [ ] Clicking the focus item opens its note; clicking the test or CI fact opens the Tests page; clicking the needs-you count opens Needs you.
- [ ] A failing CI workflow is shown in the theme's error colour; a running run or workflow has a visible running mark. Both themes.
- [ ] Renderer tests cover the wording rules and that the project row shows with no session; the strip's existing tests still pass.

## Steps
- [ ] Read the strip code in `desktop/src/renderer/renderer.ts` (from line 15713; the hide rule near line 15821) and its CSS. Split the hide rule so it hides only the session row.
- [ ] Add an IPC call for the other projects' count beside the home window's code.
- [ ] Build the row from `GET /api/cockpit/project-row`, with the wording decided by the sidecar.
- [ ] Look at it in the live harness (memory: acceptance walk venue), at the default and a narrow window width, light and dark.

## Acceptance checks reopened
- TST-0064: the strip now shows with no live session; re-read its expectations.
- TST-0011: the strip rows it names.

## Notes
- The strip grows by one row, about 22 pixels, taken from the space between the document and the terminal.

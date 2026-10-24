---
type: "[[task]]"
id: TASK-0683
aliases: ["TASK-0683"]
title: "The strip above the terminal grows a project row that shows whenever a workspace is open"
status: done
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
- [x] `#agent-strip` has two rows. The session row is today's row and keeps its current rule: shown while a session is live or dispatches are queued. The project row shows whenever a workspace is open.
- [x] The project row shows, left to right, what FEAT-0162 question 3 settles; on the recommended answer: focus item with status and phase, validator errors and review-stale (each left out at zero), `N need you` and `M in other projects`, the test run, CI, and the routing hint dimmed.
- [x] `N needs you` for one and `N need you` for more; `M in other projects` only above zero and `M+` when a project could not be read or is older than a day. Neither is ever 0.
- [x] The other projects' count comes from the main process over IPC, computed by the function the draft home window uses (`desktop/src/ipc/home-window.ts`), not from `needs-elsewhere.json`.
- [x] The row redraws on `cockpit:test-run`, on validation and snapshot changes, on a tick of a few seconds while a run or a CI workflow is running, and on workspace switch. Only the row is redrawn.
- [x] Clicking the focus item opens its note; clicking the test or CI fact opens the Tests page; clicking the needs-you count opens Needs you.
- [x] A failing CI workflow is shown in the theme's error colour; a running run or workflow has a visible running mark. Both themes.
- [x] Renderer tests cover the wording rules and that the project row shows with no session; the strip's existing tests still pass.

## Steps
- [x] Read the strip code in `desktop/src/renderer/renderer.ts` (from line 15713; the hide rule near line 15821) and its CSS. Split the hide rule so it hides only the session row.
- [x] Add an IPC call for the other projects' count beside the home window's code.
- [x] Build the row from `GET /api/cockpit/project-row`, with the wording decided by the sidecar.
- [x] Look at it in the live harness (memory: acceptance walk venue), at the default and a narrow window width, light and dark.

## Acceptance checks reopened
- TST-0064: the strip now shows with no live session; re-read its expectations.
- TST-0011: the strip rows it names.

## Notes
- The strip grows by one row, about 22 pixels, taken from the space between the document and the terminal.
- **Done 2026-10-24.** The project row is its own element, `#project-row`, directly above `#agent-strip`, styled as the same strip. The session row's hide rule is untouched, so it still shows only while a session is live or dispatches are queued; the project row shows whenever a sidecar is ready, and hides when the workspace's sidecar goes. A sidecar older than the route answers 404 and the row stays hidden.
- **Clicking the needs-you count switches the navigator to Overview**, where the Needs you group sits at the top; there is no separate Needs you page.
- **Narrow windows.** The row leaves out facts, least needed first (`PROJECT_ROW_DROP_ORDER`: route, validator, needs, focus), until it fits; the test run and CI are never left out. Seen at a 760-pixel window: only `CI ✗ link-check 65c6de9` remained.
- **The other projects' count** is `needs:others` over IPC (`ipc/needs-others.ts`, the plugin's rules), answered from the shell's 30-second counting pass, or counted again when that pass is older than 45 seconds or instrumentation is off.
- **TST-0064 re-read:** its expectation is "the activity strip fills" while an agent runs. That still holds; the session row is unchanged. The project row showing with no session does not contradict it.

## Verification

- `node --test tests/*.test.mjs` in `desktop/` after `npm run build`: 234 pass, 2026-10-24 (5 new in `tests/project-row.test.mjs`).
- `.venv/bin/python -m pytest -q`: 2298 passed, 1 failed, 12 skipped. The failure was `test_nothing_declares_who_runs_a_test_except_the_command`: `kind: manual`, added to TST-0011 and TST-0026 earlier the same day in 84d25a8, is a field this repo forbids. Removed; the file passes (8 passed). `test_remote_peer_refusal.py`'s guard count went from 41 to 42 for TASK-0682's route, recorded in the test.
- Seen in a hidden Electron window loading `desktop/harness/live-harness.html` against a sidecar on this repo with this change, light and dark at 1400 pixels and light at 760: `TASK-0683 doing · PHASE-046 · 11 review-stale · 11 need you · CI ✗ link-check 65c6de9 · route: implement here`, with the CI fact in the error colour. A running test run was not seen live; its wording is covered by `tests/test_project_row.py`.


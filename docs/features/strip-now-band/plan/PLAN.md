---
type: "[[plan]]"
title: "Delivery plan: the strip above the terminal as a Now trail and one row per worker"
status: draft
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]", "Edwin 2026-10-25, quoted in the feature note"]
implements: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
related: ["[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]", "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]", "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the Now band above the terminal

The sidecar learns which tickets each worker touches and which item the session works on now; then the renderer redraws the strip from those two answers. Four tasks, in order. Edwin has answered every question, so nothing waits on him.

## Delivery sequence

1. [[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates|TASK-0690]]: `agent_hooks.py` records, for the main session and for each agent, the tickets it reads, writes and creates, with times, and serves them on `/api/cockpit/sessions` and `/api/cockpit/state`. A finished agent stays in the answer for about a minute. Python only.
2. [[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now|TASK-0691]]: the sidecar names the Now item from the main session's tickets, with its phase and parent, titles and statuses, and whether it is the focus item. Served on `/api/cockpit/state`. FEAT-0164's overview uses the same answer.
3. [[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker|TASK-0692]]: the renderer replaces `#project-row` and `#agent-strip` with the trail line and the worker rows, keeps tests, CI and the dot, removes what decision 3 drops, and moves the meters into `#agent-strip-detail`.
4. [[TASK-0693-The-Now-Bands-Promises-Are-Proved-And-The-Register-Updated|TASK-0693]]: each criterion proved, the capability register rewritten, the change note, PHASE-046's exit criterion rewritten, FEAT-0162's retired criteria marked, TST-0099 matched to what was built.

## Dependencies

- **Hard:** TASK-0691 needs TASK-0690's per-worker tickets. TASK-0692 needs both.
- **Soft:** FEAT-0164's TASK-0694 needs TASK-0691, and its TASK-0695 removes the overview's Now band only after TASK-0692 has put the trail in the strip.

## Open questions

None. The planner's defaults for strip items Edwin's answers do not name are in FEAT-0163, decision 6.

---
type: "[[test]]"
id: TST-0099
aliases: ["TST-0099"]
title: "The strip above the terminal shows the item the session works on as a trail, and one row per worker with the tickets it reads, writes and creates as it happens"
status: active
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
scope: feature
level: acceptance
entrypoint: "The band above the embedded terminal, in the cockpit window"
command: ""
last_verified: ""
covers: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
issues: []
tasks: ["[[TASK-0690-The-Sidecar-Records-The-Tickets-Each-Worker-Reads-Writes-And-Creates]]", "[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]", "[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]", "[[TST-0064-Session-Visible-While-Runs]]"]
area: ""
after: []
tags: [test, acceptance, agent-strip, agents]
---

# The strip shows the Now trail and what each worker touches

## Purpose

Confirms what FEAT-0163 promises: above the terminal, the band names the item the main session works on as a phase, feature and task trail, and gives the main session and each running agent a row listing the tickets it reads, writes and creates. What the window already shows elsewhere is gone from the band, and the meters are in the ▾ panel.

## Setup

- The cockpit app restarted on a build with TASK-0692, with project-os-cockpit open and its terminal shown.
- A scratch task to work on, for example a new `TASK-*` note at `backlog` under any open feature, so nothing real is changed. Delete it after the walk.
- The cheapest way to get agents: in the terminal, ask Claude to run two `Explore` agents and one `planner` agent at once, each told to read a named ticket and the planner told to create a scratch task note.

## Steps

1. With no Claude session running, look at the band.
2. Start Claude in the terminal and ask it to edit the scratch task's Notes section.
3. Ask it to edit a ticket in another phase than the scratch task's, then to read (not edit) a third ticket.
4. Ask it to start the three agents described in Setup.
5. While they run, open the ▾ panel.
6. Wait about a minute after the agents finish.
7. Hover and click each element of the trail and the focus tag.
8. Narrow the cockpit window step by step to its smallest width.

## Expect

- Step 1: line 1 shows the snapshot's focus item as a trail (`PHASE-… ▸ FEAT-… ▸ TASK-…`), each chip with its ID, title and status. No worker rows. No `focus is` tag.
- Step 2: within a few seconds the trail moves to the scratch task, and a dim `focus is <ID> ↗` tag follows it. The main row reads `main · claude` and lists the scratch task marked written. It shows no current call.
- Step 3: the trail moves to the most recently edited ticket. The read ticket appears on the main row marked read and does not move the trail.
- Step 4: one row per agent, at most 4 rows in all. Each agent row names its kind, the call it runs now, and the ticket it read; the planner's row shows its new note marked created. None of these tickets appears on the main row, and the trail does not move.
- Step 4: an agent whose tickets are all in another phase says so on its row (`in PHASE-016`). An agent that also touches a ticket on the trail does not.
- Step 5: the ▾ panel lists every worker and shows the context %, weight, cache and cost meters at its top. The rate-limit pip is not there: it has been in the left pane's account budget block since FEAT-0035.
- Step 6: each finished agent's row is marked done for about a minute and then goes.
- Throughout: the band shows no last prompt text, no state words beside the dot, no wrong-model warning, no validator or review-stale counts, no needs-you counts, no uncommitted or unpushed counts and no routing hint. A test run and CI still appear as TST-0098 steps describe.
- Step 7: each trail element opens its note, and its tooltip gives the full title; the focus tag opens the focus item.
- Step 8: the phase title shortens and goes first, then the feature title, then the `focus is` tag, then the item's title. The IDs and statuses stay until the trail itself is cut off. The test run and CI never go. Agent rows lose their call before their tickets.

## Not this check

- That the line above the Claude prompt is gone in cockpit terminals: [[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI|TST-0098]].
- Reads made through shell commands such as `cat`; the band is not expected to show them.
- The overview's phase section, which uses the same Now item: [[TST-0100-The-Overview-Leads-With-The-Phase-Being-Worked-On|TST-0100]].

---
type: "[[test]]"
id: TST-0097
aliases: ["TST-0097"]
title: "In a cockpit terminal, /cockpit-needs and /cockpit-release answer in a pane without a Claude turn, and neither exists outside a cockpit terminal"
status: active
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-14
updated: 2026-10-24
source: ["[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"]
scope: feature
level: acceptance
entrypoint: "/cockpit-needs and /cockpit-release, in a new cockpit terminal running claude"
command: ""
last_verified: ""
covers: ["[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"]
issues: []
tasks: ["[[TASK-0671-The-Shell-Keeps-A-File-Saying-What-Needs-You-In-The-Other-Projects]]", "[[TASK-0672-The-Sidecar-Answers-What-The-Line-Needs-In-One-Request]]", "[[TASK-0675-Cockpit-Needs-And-Cockpit-Release-Answer-In-A-Pane-Without-A-Turn]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TASK-0673-The-Cockpits-Facts-Join-The-End-Of-The-Project-Line]]", "[[TASK-0674-Open-In-Cockpit-Brings-The-Cockpit-Forward-On-The-Focus-Item]]", "[[TASK-0684]]", "[[project-os-dev#TST-0047-A-Claude-Session-Shows-The-Project-Line-And-Names-A-Wrong-Model-And-A-Shell-Edit]]", "[[TST-0096-A-Permission-Prompt-Is-Answered-From-The-Needs-You-Card]]"]
area: ""
after: ["[[TST-0096-A-Permission-Prompt-Is-Answered-From-The-Needs-You-Card]]"]
tags: [test, acceptance, cockpit-plugin, claude-code]
---

# The two cockpit commands answer in a pane

> [!note] Narrowed 2026-10-24 ([[TASK-0684]])
> This check used to confirm the cockpit's counts and an Open in cockpit button at the end of the project line above the Claude prompt. Edwin moved those facts to the strip above the cockpit's terminal ([[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands|FEAT-0162]], checked by TST-0098) and dropped the button. Old steps 1 to 5 and 10 are gone; steps 6 to 9 are now 1 to 4. The file name keeps the old title so links still resolve.

## Purpose

Confirms what is left of FEAT-0157 for a person in a cockpit Claude terminal: the two commands answer without a Claude turn, and neither appears in a terminal the cockpit did not open.

## Setup

- The desktop app rebuilt and restarted after TASK-0684, so the plugin is current and the shell writes `needs-elsewhere.json`.
- At least one other project open in the cockpit with something owed, and one with nothing owed.

## Steps

1. Type `/cockpit-needs`. **Expect:** a pane with this project's owed kinds and each other project's count and source; no Claude turn starts, and nothing about it appears in the transcript. Esc closes it.
2. Type `/cockpit-release`. **Expect:** a pane with the release's name and whether it is prepared, its item count since the last release, whether manual checks block it and how many, and what is still owed. These agree with the cockpit's release page; the page's other parts (settle, coverage, confidence) are not in the pane. No Claude turn.
3. Open a plain macOS Terminal in the same repo and start `claude`. **Expect:** `/cockpit-needs` is not a known command.
4. In a cockpit terminal with `COCKPIT_NO_INSTRUMENT=1` exported before `claude`. **Expect:** `/cockpit-needs` is not a known command.

## Expected result

Every step's **Expect** holds.

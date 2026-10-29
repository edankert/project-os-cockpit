---
type: "[[test]]"
id: TST-0107
aliases: ["TST-0107"]
title: "A project with a live Claude session has a sidecar after a restart, and its card answers its prompt"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "The left pane's Projects panel after a restart"
command: ""
last_verified: ""
covers: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
issues: []
tasks: ["[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"]
area: ""
after: []
tags: [test, acceptance, sidecar, projects, approvals]
---

# A project with a live Claude session has a sidecar after a restart

## Purpose

Confirms what FEAT-0171 promises: a project with a live Claude session can answer its permission prompt from its card, even when it has not been opened since the cockpit restarted.

## Setup

- The cockpit app on a build with TASK-0755.
- Two projects, A and B, each with a Claude session running in a cockpit terminal. A third project, C, with no session.

## Steps

1. Open project A only, then restart the cockpit.
2. Wait 15 seconds; read the Projects panel.
3. In project B's session, ask for something that raises a permission prompt.
4. Answer it with Allow from B's card, without opening B.
5. Open project B.

## Expect

- Step 2: A is open; B and C are not.
- Step 3: the prompt appears in B's card, with its command and Allow and Deny.
- Step 4: B's session continues, as with FEAT-0159's Allow.
- Step 5: B opens at once, with no sidecar starting message.
- Throughout: C has no sidecar (its card keeps its saved facts).

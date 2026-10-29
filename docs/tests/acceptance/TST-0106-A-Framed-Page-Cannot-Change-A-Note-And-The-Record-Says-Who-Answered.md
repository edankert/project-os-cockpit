---
type: "[[test]]"
id: TST-0106
aliases: ["TST-0106"]
title: "A framed page cannot change a note, and the record says whether Edwin or an agent answered"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "A design page in the cockpit's viewer, a note's status row, and a terminal"
command: ""
last_verified: ""
covers: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
issues: ["[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"]
tasks: ["[[TASK-0753-A-Framed-Page-Cannot-Make-A-Write]]", "[[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
area: ""
after: []
tags: [test, acceptance, security, sidecar, bar]
---

# A framed page cannot change a note, and the record says who answered

## Purpose

Confirms what FEAT-0170 promises: no framed page can change a note, and every answer is recorded under the person or agent who gave it.

## Setup

- The cockpit app restarted on a build with TASK-0753 and TASK-0754.
- A scratch HTML page under this repo's `docs/` whose script posts a status change for a test issue to its own sidecar, once with `Content-Type: text/plain` and once with `application/json`.
- A test issue at `triage`.

## Steps

1. Open the scratch page in the cockpit's viewer and let its script run.
2. Open the test issue and accept it from its status row.
3. In a cockpit terminal, send the same kind of transition for another test issue with `curl` and no secret.
4. In a cockpit terminal, run `cockpit focus` on a note.

## Expect

- Step 1: the test issue is unchanged, and the sidecar's log shows both requests refused.
- Step 2: the issue is accepted, and the record names Edwin's OS username.
- Step 3: the request is accepted and the issue moves, and the Decision record line names `agent`, not Edwin. Nothing is refused for lacking the secret (Edwin, 2026-10-29: "Record who, refuse nothing"); only the record says who.
- Step 4: focus moves as before.

## Not this check

- The bar and its cards: FEAT-0172's check, written when that feature is scaffolded.

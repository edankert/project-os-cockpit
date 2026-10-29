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
2. Open the test issue and accept it from its status row, typing a reason in the "why" box. A status change writes its dated line, which names who made it, only when it carries a reason (FEAT-0095); with the box empty the note shows only the new status, so this check could not see who acted. Changed 2026-10-29 after the agent pre-walk below found the empty box left nothing to check.
3. In a cockpit terminal, send the same kind of transition for another test issue with `curl`, no secret, and a `note` (the reason), for the same cause as step 2.
4. In a cockpit terminal, run `cockpit focus` on a note.

## Expect

- Step 1: the test issue is unchanged, and the sidecar's log shows both requests refused.
- Step 2: the issue is accepted, and the record names Edwin's OS username.
- Step 3: the request is accepted and the issue moves, and the Decision record line names `agent`, not Edwin. Nothing is refused for lacking the secret (Edwin, 2026-10-29: "Record who, refuse nothing"); only the record says who.
- Step 4: focus moves as before.

## Not this check

- The bar and its cards: FEAT-0172's check, written when that feature is scaffolded.

## Agent pre-walk, 2026-10-29

This is an agent's walk, not Edwin's, and it marks nothing: the status and `last_verified` are unchanged.

Venue: main at 0044f94. A sidecar on a scratch copy of this repo's `docs/`, started as the shell starts one, with the secret on standard input (port 8803). Four scratch issues at `triage`. Step 1 ran in a hidden scratch Electron window loaded from `file://`, framing the scratch page with the viewer's own attributes (`sandbox="allow-scripts"`, `referrerpolicy="no-referrer"`, `/framed/<path>?theme=light`); the frame's text was read over the DevTools protocol. Step 2 sent the status row's request through the shell's built `sidecar-write.js` (the `sidecar:write` channel the window uses), pointed at that sidecar and its secret. Edwin's cockpit app was not used.

| Step | Walked | Result | What was seen |
| --- | --- | --- | --- |
| 1 | Yes, in a scratch window framing the page as the viewer does, not in the cockpit's own viewer | Pass | The frame read `text/plain -> threw TypeError: Failed to fetch \| application/json -> threw TypeError: Failed to fetch`. The sidecar log shows `POST /api/notes/transition` answered 403, and `OPTIONS /api/notes/transition` answered 501 (the JSON write's preflight; its POST was never sent). ISS-9901 stayed at `triage`. |
| 2 | Yes, through the shell's `sidecar:write` module | Defect | The status row offered Accept, Defer and Decline. Accept answered `"actor": "user:edwin"` and set `status: "open"`. With "why" left empty, which the row treats as the normal case, the note gained no line naming anyone, and nothing else records who made the change. With a reason typed, the note gained `> [!note] Accept — 2026-10-29 (user:edwin)`. A signed request whose body named `user:mallory` was also recorded as `user:edwin`. |
| 3 | Yes, with `curl` and no secret | Defect, same cause as step 2 | Both requests were accepted, not refused, and the issues moved to `open`; each answered `"actor": "agent"`. The one sent with a reason and `"actor": "user:edwin"` in its body gained `> [!note] Accept — 2026-10-29 (agent)`. The one sent without a reason gained no Decision record line. |
| 4 | Yes, with the `cockpit` CLI against the sidecar | Pass | `cockpit -> /docs/issues/ISS-9902-Walk-Test-Issue-9902.md`; `cockpit state` shows the agent focus on ISS-9902. No cockpit window was open, so the window moving was not seen. |

The defect in steps 2 and 3: a transition records who made it only when a reason is typed. `_append_decision_record` in `src/project_os_cockpit/note_writes.py` returns the note unchanged when the reason is empty. That is FEAT-0095's design: "the file is byte-identical to what this wrote before the field existed". So the Expect lines hold only when a reason is given. Either the steps should say to type a reason, or a transition should always write its dated line. That choice is Edwin's, so it is not changed here.

A related defect was found while walking TST-0107 and is fixed in [[TASK-0802-A-Sidecar-Started-In-The-Background-Leaves-The-Open-Projects-Focus-Alone|TASK-0802]]. Before the fix, after a restart with live Claude sessions in other projects, step 4 would have failed on the real app: `cockpit focus` in the project on screen stopped moving the window.

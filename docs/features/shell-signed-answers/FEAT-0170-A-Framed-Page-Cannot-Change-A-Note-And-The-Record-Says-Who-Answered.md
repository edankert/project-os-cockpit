---
type: "[[feature]]"
id: FEAT-0170
aliases: ["FEAT-0170"]
title: "A page framed in the cockpit cannot change a note, and every answer says whether Edwin or an agent gave it"
status: planned
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Who answered', D8 and round 3"
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "No page framed in the cockpit, whether a design page, a note's HTML or an agent's widget, can make a write the sidecar accepts. Every write that answers for Edwin carries the shell's secret and is recorded under his name; any other write is recorded as an agent's, and a transition only Edwin may make is refused without the secret."
requirements: []
tasks:
  - "[[TASK-0753-A-Framed-Page-Cannot-Make-A-Write]]"
  - "[[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
  - "[[REQ-0027-Every-Write-Guarded]]"
  - "[[REQ-0028-Evidence-Names-Its-Witness]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"
  - "[[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]]"
  - "[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
---

# A framed page cannot change a note, and the record says who answered

## Goal

A page framed in the cockpit cannot change a note, and every answer says whether Edwin or an agent gave it. This is the first prerequisite of [[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar|PHASE-047]]: the bar will frame an agent's widget (D8), and an answer from the bar must be provably Edwin's.

## Scope

In scope:

- **Close ISS-0301.** Today a framed page passes the sidecar's only write gate, `_require_loopback`, because it runs on the same Mac. The `Content-Type` guard from TASK-0632 forces a preflight, but nothing else stops a write. This feature makes every write route refuse a request a framed page can send (TASK-0753).
- **Who answered.** The shell already holds a per-sidecar secret, sent in `X-Cockpit-Secret` from its main process for two routes (FEAT-0159, TASK-0664). This feature makes the secret the mark of Edwin's answers on every route that records a human verb: a status transition, a review verdict, a tick, a check verdict, an approval. A write without it is recorded as the agent's, and a transition reserved for Edwin under REQ-0026 is refused (TASK-0754).
- **Stop claiming `user:edwin` from the page.** The renderer sends `actor: 'user:edwin'` or `reviewer: 'user:edwin'` in the request body at about ten places (`desktop/src/renderer/renderer.ts`, lines 2136, 2313, 7776, 7791, 7867, 7893, 8046, 8563, 8716 and 9090 on 2026-10-29). Any request can claim the same. The sidecar decides the actor from the secret instead.

Out of scope:

- The bar and its cards (FEAT-0172).
- Logins for the phone or tablet reader (REQ-0034, PHASE-029). The `0.0.0.0` render surface stays read-only.

## Acceptance

- A page framed by the cockpit's viewer, with scripts allowed, sends a write to its own sidecar with each of the four content types a browser sends without asking (`text/plain`, form-encoded, multipart, absent) and with `application/json`; the sidecar changes nothing in every case.
- A write sent by the cockpit for Edwin (a status transition, a review verdict, a tick, a check verdict, an approval) is recorded under his OS username, and the request body cannot change that name.
- The same write sent from a terminal on the same Mac without the shell's secret (for example with `curl`, or through the `cockpit` CLI) is recorded as an agent's. If it is a transition only Edwin may make, it is refused with a message that says so, and the note is unchanged.
- Agent writes the cockpit already accepts without the secret (`cockpit focus`, `cockpit signal`, agent hooks, the dispatch queue) keep working.
- The renderer never holds the secret.
- ISS-0301 is shown to Edwin before it is set to `fixed` ([[ISS-0313]]).

## Verification

Not built yet.

## Findings

- `_require_shell_secret` exists (`src/project_os_cockpit/server.py`, about line 2252) and guards two routes today: `POST /api/cockpit/approve` and `POST /api/cockpit/deliveries`.
- `server.py` has 43 calls to `_require_loopback(`. Each write route needs a decision: Edwin-only (secret required), agent-allowed (recorded as agent), or either (recorded as whichever).
- ISS-0301 lists three cheap layers not yet made: an `Origin` or `Sec-Fetch-Site` check on writes, a Content-Security-Policy on framed files, and the secret itself. A sandboxed frame sends `Origin: null`.
- [[RISK-0008-The-Sandbox-Is-The-Only-Boundary]] and [[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]] should be re-read once this lands.

## Risk scan

One trigger applies: a security boundary changes. RISK-0008 and RISK-0013 already cover it; no new risk note.

## Links

- Plan: `plan/PLAN.md` beside this note
- Tasks: [[TASK-0753-A-Framed-Page-Cannot-Make-A-Write]], [[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]]
- Acceptance check: [[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]

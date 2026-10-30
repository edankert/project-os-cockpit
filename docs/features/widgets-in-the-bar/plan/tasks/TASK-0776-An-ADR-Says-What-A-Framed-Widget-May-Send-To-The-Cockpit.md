---
type: "[[task]]"
id: TASK-0776
aliases: ["TASK-0776"]
title: "An ADR says what a framed widget may send to the cockpit window"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-30
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], ADR-0042 (any change to the frame's sandbox is a security change); FEAT-0176 open question 1"]
parent: "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]", "[[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It]]"]
related: ["[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]", "[[ADR-0042-What-May-Be-Framed]]", "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"]
tests: []
---

# An ADR says what a framed widget may send to the cockpit window

FEAT-0176 owes its own ADR before any widget code is written. ADR-0042 says the frame's sandbox is the only boundary, and that any change to it is a security change reviewed as one. A message channel from a widget to the cockpit window is such a change.

## Definition of Done
- [x] A proposed ADR beside ADR-0042 states ([[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]], decisions 1, 3, 4, 5 and 9):
    - whether a widget gets `allow-scripts` (FEAT-0176 open question 2; without it a widget is a static picture);
    - what message a widget may post: a proposed answer as text, with a size limit;
    - how the cockpit checks the sender: the message's source must be the bar's current widget frame;
    - what the cockpit does with any other message: ignore it, and log it;
    - that a widget never reaches the sidecar (FEAT-0170 already refuses a framed page's writes).
- [x] Edwin accepts the ADR. Accepting an ADR is his move (`HUMAN_TRANSITIONS`). **Done:** Edwin 2026-10-30, in the terminal: '1 close, 2 accept'.

## Files it touches
- `docs/decisions/ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer.md` (new).

## Result

ADR-0046 is written and `proposed`; this task stays `doing` until Edwin accepts it. It recommends option 2: a widget gets `allow-scripts` and nothing else, and may post one message, a proposed answer of 1 to 500 characters. The cockpit takes it only from the bar's current widget frame, shows it beside its own Send button, and holds Send for half a second after it changes. TASK-0777 and TASK-0778 are built to that option, ahead of acceptance, at the main session's request; if Edwin chooses another option, they change with it.

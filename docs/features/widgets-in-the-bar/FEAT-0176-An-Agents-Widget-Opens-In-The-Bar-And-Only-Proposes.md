---
type: "[[feature]]"
id: FEAT-0176
aliases: ["FEAT-0176"]
title: "An agent's widget opens framed in the bar; a click in it only proposes an answer, and the cockpit's Send sends it"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D8 ('Edwin agreed, 2026-10-29'), round 3 scenario 7"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "For a request the cockpit's own cards do not cover, an agent can send a small HTML page that opens framed and sandboxed inside the bar. A click in the widget only proposes an answer; the cockpit's Send button, outside the frame, shows the proposal and sends it. A widget cannot change a note or reach the sidecar."
requirements: []
tasks:
  - "[[TASK-0776-An-ADR-Says-What-A-Framed-Widget-May-Send-To-The-Cockpit]]"
  - "[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]"
  - "[[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]]"
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]"
  - "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"
---

# An agent's widget opens in the bar and only proposes

## Goal

An agent can send a small page into the bar for anything the cockpit's own cards do not cover (D8). The page is framed and sandboxed. A click in it only proposes an answer; Edwin sends it with the cockpit's own Send button, outside the frame.

## Scope

- `cockpit ask --widget <file>` files a card whose body is an HTML file under the project's `docs/`, framed in the bar with the same sandbox as the viewer.
- The widget proposes by posting a message to the cockpit window. The cockpit shows the proposed answer as text beside Send, and sends nothing until Edwin presses Send.
- A widget cannot reach the sidecar or change a note (FEAT-0170).

Out of scope: widgets for the phone reader. Widgets from outside the project's `docs/`.

## Acceptance

- A widget card frames the agent's page in the bar with the note above as context.
- A click in the widget shows its proposed answer beside the cockpit's Send button; nothing is sent until Send is pressed.
- A widget that tries to post to the sidecar, change a note, or read the cockpit's page fails, and the bar still works.
- A message to the cockpit window from anything but the bar's current widget frame is ignored.
- The answer sent is the text shown beside Send, recorded and delivered as in FEAT-0173.

## Findings

- **Prerequisite: FEAT-0170.** Today a framed page can make the sidecar change notes (ISS-0301). Edwin agreed that this is fixed before any of this is built (D8).
- [[ADR-0042-What-May-Be-Framed]] says the frame's sandbox is the only boundary and that any change to it is a security change, reviewed as one. A message channel from the frame to the cockpit is such a change.
- Round 3's page draws a widget in scenario 7.
- A widget card is built: the bar frames the page, a click in it proposes, and the cockpit's Send sends the text shown. `card_widget.py` checks the page on filing and refuses a Send with no text; `bar-widget.ts` draws the frame and checks each message's sender. The acceptance walk is [[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]].
- `cockpit ask --widget` is two helpers in `cli.py`, waiting for TASK-0763's `cmd_ask` to call them.

## Open questions

- **[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]] is `proposed`, and Edwin decides it.** It answers what a widget may send (a proposal of 1 to 500 characters), how the sender is checked (the bar's current widget frame, with a null origin), and what happens to anything else (ignored, and logged if it claims to be a widget's). It also answers whether a widget gets `allow-scripts`: yes, and no other flag. The code is built to its option 2.

## Tasks

TASK-0776 to TASK-0778; the order is in `plan/PLAN.md`. TASK-0776 is the ADR.

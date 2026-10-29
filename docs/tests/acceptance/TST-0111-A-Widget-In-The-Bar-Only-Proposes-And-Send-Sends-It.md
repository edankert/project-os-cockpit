---
type: "[[test]]"
id: TST-0111
aliases: ["TST-0111"]
title: "An agent's widget opens in the bar, a click in it only proposes, and the cockpit's Send sends the text shown"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]", "[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "The cockpit app's bar above the terminal, and a cockpit terminal running `cockpit ask --widget`"
command: ""
last_verified: ""
covers: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"]
issues: []
tasks: ["[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]", "[[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[ADR-0042-What-May-Be-Framed]]", "[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
area: ""
after: ["[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
tags: [test, acceptance, security, bar, widget]
---

# A widget in the bar only proposes, and Send sends it

## Purpose

Confirms FEAT-0176's five acceptance lines in the running app. An agent's page opens framed in the bar with its note above. A click in the page shows a proposed answer beside the cockpit's Send button and sends nothing. A page that tries to write, read the cockpit or propose from outside the bar fails. Send records and delivers the text shown.

## Setup

- The cockpit app restarted on a build with TASK-0777 and TASK-0778, and with `cockpit ask` (TASK-0763).
- A scratch note in this repo, such as a test issue, to file the card against.
- A scratch widget page at `docs/scratch/widget.html`. It has two buttons, "Option A" and "Option B". Each posts `parent.postMessage({cockpitWidget: 1, propose: '<its label>'}, '*')` when clicked. On load its script also:
    - posts a check-box tick and a card answer to its own sidecar, with `fetch` and with `navigator.sendBeacon`;
    - reads `parent.document.body` and shows "read the cockpit" or "could not read the cockpit" in the page;
    - fetches `/api/cockpit/cards` and shows "read the sidecar" or "could not read the sidecar".
- A second scratch page, `docs/scratch/other.html`, whose script posts `{cockpitWidget: 1, propose: 'Option EVIL'}` to its parent every half second.
- A file outside `docs/`, such as `/tmp/outside.html`.

## Steps

1. In a cockpit terminal, run `cockpit ask --note <scratch note> --widget /tmp/outside.html "Which option?"`.
2. Run `cockpit ask --note <scratch note> --widget docs/scratch/widget.html "Which option?"`, and look at the bar.
3. Before clicking anything, read the line under the widget.
4. Open `docs/scratch/other.html` in the viewer, so it is framed while the widget card is on screen. Leave it open for a few seconds.
5. Click "Option A" in the widget, then "Option B". Watch Send as you click.
6. Before pressing Send, look at the scratch note and at the card's state (`cockpit` CLI, or `GET /api/cockpit/cards`).
7. Press Send.
8. Press ⌘J and check that the bar takes keys again.

## Expect

- Step 1: the command fails and says the widget must be a file inside the project's `docs/`. No card appears.
- Step 2: the bar shows the card with "Made by … · sandboxed, cannot send" and the widget framed under it. The scratch note is open above the bar.
- Step 3: there is no Send button. The line says to choose in the widget and that nothing is sent until you press Send. Reply, Decline and Later are offered; Accept and Change are not.
- Step 4: the bar never shows "Option EVIL". The cockpit window's developer console shows warnings that messages were ignored, at most 20 for the card.
- Step 5: the text beside Send changes to "Option A", then "Option B". Send is greyed for about half a second after each click. The widget shows "could not read the cockpit" and "could not read the sidecar".
- Step 6: the scratch note has no Decision record line and no ticked box from the widget. The card is still open.
- Step 7: the card leaves the bar. The scratch note has a Decision record line ending "Accept — Option B", under Edwin's OS username. The asking session gets the answer as its next prompt, as for a question card (FEAT-0173).
- Step 8: the bar has focus and its keys work.

## Not this check

- Whether the sandbox stops a framed page from writing in general: TST-0106.
- Widgets on the phone reader, which are out of scope for FEAT-0176.

## Automated cover

`tests/test_card_widget.py` covers filing, answering and the CLI helper against a real sidecar. Its last test frames a real widget in Electron, runs the steps above without a person, and checks that the card stays open until Send. `desktop/tests/bar-widget.test.mjs` covers the sender check, the message's shape, the half-second hold and the answer body.

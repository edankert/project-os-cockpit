---
type: "[[feature]]"
id: FEAT-0176
aliases: ["FEAT-0176"]
title: "An agent's widget opens framed in the bar; a click in it only proposes an answer, and the cockpit's Send sends it"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-30
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D8 ('Edwin agreed, 2026-10-29'), round 3 scenario 7"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "For a request the cockpit's own cards do not cover, an agent can send a small HTML page that opens framed and sandboxed inside the bar. A click in the widget only proposes an answer; the cockpit's Send button, outside the frame, shows the proposal and sends it. A widget cannot change a note or reach the sidecar."
requirements: []
tasks:
  - "[[TASK-0776-An-ADR-Says-What-A-Framed-Widget-May-Send-To-The-Cockpit]]"
  - "[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]"
  - "[[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It]]"
  - "[[TASK-0790-The-Reviews-Findings-On-The-Widget-In-The-Bar-Are-Fixed]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]]"
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_response: "All five findings that asked for a change are fixed in TASK-0790 (the a key sends, a repaint keeps the frame, the draftFor guard has a test, the Electron test says which check stops which probe, the limits are written down); the two that asked for a record are recorded."
review_response_date: 2026-10-29
review_round: "2"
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

- ~~**[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]] is `proposed`, and Edwin decides it.**~~ **Answered.** Edwin accepted ADR-0046 on 2026-10-30, in the terminal: "2 accept". It answers what a widget may send (a proposal of 1 to 500 characters), how the sender is checked (the bar's current widget frame, with a null origin), and what happens to anything else (ignored, and logged if it claims to be a widget's). It also answers whether a widget gets `allow-scripts`: yes, and no other flag. The code is built to its option 2.

## Tasks

TASK-0776 to TASK-0778, then TASK-0790 for the review's findings; the order is in `plan/PLAN.md`. TASK-0776 is the ADR.

## Known limits

- **A local process with no `Origin` header can answer a widget card through the answer route.** The sidecar records it as `agent` and does not deliver it as Edwin's answer. That is the rule "record who, refuse nothing" (Edwin, 2026-10-29, [[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]). A widget itself cannot do this, because a browser always sends its origin.
- **A widget can navigate its own frame to another page and still propose.** The frame stays sandboxed with an opaque origin wherever it goes, so it can read and write nothing. Edwin still presses Send, and the text he sees beside Send is the text that is sent.

## Review

Two reviewers, each from a clean context, read commit 6c15fde with the `--widget` wiring in `cli.py`. They agreed the five acceptance criteria hold. Seven findings; the fixes are TASK-0790.

| Finding | Verdict | What was done |
| --- | --- | --- |
| The `a` key did nothing on Send: the widget's key hook returned null, and the bar then looked for `a` among the offered answers, which the widget had cut to Reply, Decline and Later. The test asserted the wrong thing. | Right | `a` now calls the renderer's `barAnswer('accept')`, as clicking Send does, and does nothing with no proposal or while it has just changed. The test checks that `accept` is sent and fails without the fix. |
| The widget reloaded whenever any note changed, because each repaint rebuilt the iframe while the proposal beside Send survived. | Right | `barWidgetPaint` in `bar-widget.ts` keeps the frame when the new bar holds an identical frame and replaces only what surrounds it. Node tests: the same card keeps the same frame element, another card or another page replaces it. |
| The `draftFor` guard in `barOnMessage` had no test. | Right | `tests/bar-widget-repaint.test.mjs` runs the built `barOnMessage` and fails without the guard. The prompt check beside it is redundant (no frame is drawn while a prompt shows); it stays, with a comment saying so. |
| `cockpit ask --widget` is untested end to end. | Already covered | `tests/test_cli_ask.py::test_ask_with_a_widget_files_a_widget_card_framing_the_page` runs `cockpit ask --note REQ-0109 --widget <page>` against a live sidecar and checks the card's kind and its page path. Nothing added. |
| The Electron test stays green with only the Origin check removed. | Right about the test, not a defect in either check | Neither check was weakened. The test's docstring says the `Content-Type` check stops the `text/plain` probes and that JSON posts need a preflight the sidecar does not answer; `tests/test_write_origin.py` is the Origin check's proof. |
| A local process with no `Origin` can answer a widget card, recorded as `agent`. | Recorded | Under Known limits. |
| A widget can navigate its own frame and still propose. | Recorded | Under Known limits. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All findings are fixed. Breaking the `a` key, its half-second settle, the frame-keeping repaint, and the `draftFor` guard each failed the test that names it. The Electron test passes under FEAT-0170's sandbox policy on `/framed/`.

The frame-keeping fix is tested on a small fake DOM only; no test repaints a real Electron bar.

## Verification

- Automated Electron test: `tests/test_card_widget.py::test_a_click_in_a_widget_framed_in_electron_proposes_and_sends_nothing` frames a real widget in a hidden Electron window, has it try to write, read and navigate, and checks that a click proposes and only Send sends.
- `.venv/bin/python -m pytest -q -p no:cacheprovider -o pythonpath=src tests/test_card_widget.py tests/test_cli_ask.py`: 21 passed (2026-10-29).
- `cd desktop && npm run build && node --test tests/*.test.mjs`: 460 passed, 0 failed, including `bar-widget.test.mjs` and the new `bar-widget-repaint.test.mjs`.
- Mutations, each failing a test: the `a` key not sending; the `a` key returning null as before; `paintBar` always rebuilding; `barWidgetPaint` never keeping the frame; `barWidgetPaint` keeping a different card's frame; the `draftFor` check removed.
- Not walked: [[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]] is Edwin's walk after a restart.

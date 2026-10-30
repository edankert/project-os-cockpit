---
type: "[[adr]]"
id: ADR-0046
aliases: ["ADR-0046"]
title: "A widget framed in the bar may send the cockpit one thing, a proposed answer as text, and only the bar's current widget frame is listened to"
status: accepted
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-30
source:
  - "Edwin 2026-10-30, in the terminal: '1 close, 2 accept'. He accepted this ADR after reading a plain summary of it."
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D8 ('Edwin agreed, 2026-10-29'): an agent's widget opens framed in the bar, can only propose and never send, and ISS-0301 is fixed first"
  - "[[ADR-0042-What-May-Be-Framed]]: the frame's sandbox is the only boundary, and any change to it is a security change reviewed as one"
  - "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]], open questions 1 and 2"
decision: "A widget is framed in the bar with sandbox=\"allow-scripts\" and nothing else, from the sidecar's /framed/ route. It may post the cockpit window one message, {cockpitWidget: 1, propose: \"<text>\"}, with 1 to 500 characters of text. The cockpit accepts it only when the message's source is the window of the bar's current widget frame, the frame belongs to the card on screen, and the message's origin is \"null\". It then shows the text beside its own Send button and sends nothing. Any other message is ignored, and one that claims to be a widget's is logged. Send, outside the frame, answers the card with the text shown."
context: "DES-0018 D8 lets an agent send a small page into the bar for a request the cockpit's own cards do not cover. ADR-0042 says the frame's sandbox is the only boundary around a framed page. A page that can tell the cockpit something is a change to that boundary, so this ADR states what may cross it. FEAT-0170 already stops a framed page writing to the sidecar."
alternatives:
  - "A widget with no scripts: a static picture. Rejected: it cannot propose, and the cockpit's own cards already draw static options."
  - "A widget that answers the card itself, through the sidecar or a message the cockpit acts on at once. Rejected: a page an agent wrote would answer for Edwin."
  - "Accept a proposal from any frame, checked by its message shape alone. Rejected: the viewer, the design pages and Deck's frames are all framed pages, and any of them could then fill the bar's Send button."
consequences:
  - "A widget can run scripts, so it can draw anything and react to clicks. It still cannot read the cockpit's page, read the sidecar's JSON, write to the sidecar, open a window, or navigate the cockpit."
  - "The only thing a widget can change in the cockpit is the text beside Send on its own card. Edwin reads it before it is sent."
  - "A click in a widget moves the keyboard into the frame, so the bar's keys and ⌘J do not reach the bar until Edwin clicks outside it. Send is a button, so the mouse still finishes the answer."
  - "Repainting the bar reloads the widget, so a widget loses its own drawing state when the bar repaints. The proposal is the cockpit's and survives."
  - "Any later change to the widget's sandbox, the message's shape or the sender check is a security change under ADR-0042 and needs its own ADR."
decided_option: "2"
supersedes: ""
superseded: ""
amends: ""
related:
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"
  - "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
  - "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
tags: [adr, security, render, bar]
---

# A widget may only propose an answer

## Context

An agent can send a small HTML page into the bar above the terminal, for a request the cockpit's own cards do not cover. DES-0018 calls this a widget, and Edwin agreed to it on 2026-10-29 (D8) on two conditions. A widget can only propose an answer, never send one. And ISS-0301, where a framed page could make the sidecar change notes, is fixed first. FEAT-0170 fixed it: the sidecar refuses every POST whose `Origin` is `null` or another site.

[[ADR-0042-What-May-Be-Framed]] says the frame's sandbox is the only thing between a framed page and the cockpit. Until now nothing a framed page did reached the cockpit at all. A widget has to tell the cockpit which answer it proposes, and that is a new path out of the frame. This ADR says what may travel on it, how the cockpit knows who sent it, and what the cockpit does with anything else.

The threat is a widget that acts for Edwin. The agent wrote the widget, and the agent is the one asking the question, so a widget that could answer its own question would make the question pointless. Reading is not the concern here: the widget's author already has the project's files.

## Options

1. **No scripts.** The widget is framed with an empty `sandbox` and is a static picture. Edwin answers with the cockpit's own options. Nothing crosses the frame. It also means a widget can do nothing the cockpit's own cards cannot already do.
2. **A proposal by `postMessage`, checked against the current widget frame.** The widget runs scripts and may post one kind of message to the cockpit window: a proposed answer as text. The cockpit checks that the message came from the bar's current widget frame, shows the text beside its own Send button, and sends nothing until Edwin presses Send.
3. **The widget answers.** The widget gets a token or a same-origin frame and posts the answer to the sidecar, or posts a message the cockpit acts on at once. The widget is then a full answering surface, and a page an agent wrote can answer for Edwin.

## Decision

**Option 2.** A widget may propose an answer as text. Only the cockpit's Send button sends it.

1. **The frame.** A widget is framed in the bar with `sandbox="allow-scripts"` and no other flag. It is served by the sidecar's `/framed/<path>` route, the same route the viewer uses. That route answers with `Content-Security-Policy: connect-src 'self'`. Without `allow-same-origin` the frame has an opaque origin. Without `allow-forms`, `allow-popups`, `allow-modals` and `allow-top-navigation` it cannot submit a form, open a window, show a dialog or navigate the cockpit. The answer to FEAT-0176's open question 2 is therefore yes, a widget gets `allow-scripts`. Without it a widget could not propose, and option 1 would apply.
2. **Where a widget comes from.** It is an HTML file under the project's `docs/`. `cockpit ask --widget <file>` names it, and the sidecar refuses a card whose file is outside `docs/`, missing, or not HTML.
3. **The one message.** A widget proposes by calling `parent.postMessage({cockpitWidget: 1, propose: "<text>"}, "*")`. The text must be a string of 1 to 500 characters after trimming. Control characters other than a newline or a tab are removed, and so are the characters that reverse the direction of text, so the text shown reads as it will be sent. Any other field is ignored. A newer proposal replaces the older one.
4. **The sender check.** The cockpit window accepts a proposal only when all of these hold:
    - the message's `source` is the `contentWindow` of the bar's widget frame;
    - that frame belongs to the card on screen, so a frame left from another card is not listened to;
    - the bar is showing that card, not a permission prompt;
    - the message's `origin` is `"null"`, the origin every sandboxed frame without `allow-same-origin` has.
5. **Any other message.** The cockpit ignores it and changes nothing. A message that carries `cockpitWidget`, or that comes from the widget frame but fails a check, is logged as a warning in the cockpit window's console, at most 20 times per card. Messages from other senders that do not carry `cockpitWidget` are ignored silently, because other parts of the window may use messages for their own purposes.
6. **What Edwin sees.** The proposed text is drawn as plain text beside the cockpit's Send button, outside the frame. Until a proposal arrives, there is no Send button, only a line that says to choose in the widget. Reply, Decline and Later stay available throughout.
7. **A proposal that just changed cannot be sent.** For half a second after a proposal arrives, Send is disabled. A widget therefore cannot swap the text under Edwin's cursor as he clicks.
8. **Send.** Send answers the card with Accept, and the answer's text is the proposal shown. The sidecar records and delivers it as it does a question card's answer (FEAT-0173). The sidecar refuses an Accept on a widget card that carries no text.
9. **The widget never reaches the sidecar.** FEAT-0170 refuses a POST whose `Origin` is `null`, and the sidecar's JSON responses carry no `Access-Control-Allow-Origin`, so a widget can neither write nor read the API. The cockpit sends the widget nothing back: the channel goes one way.

## Alternatives

- **Option 1, rejected.** It is the safest, but a widget that cannot react to a click is a picture. Edwin called widgets "in general the best" (D0) because they can draw a comparison the cockpit's cards cannot; a picture loses that.
- **Option 3, rejected.** It turns a page the asking agent wrote into something that answers for Edwin. D8 says a widget only proposes, and this ADR exists to keep that true.
- **Checking the message's shape and not its sender, rejected.** Every frame in the cockpit window can post to it: the viewer, a design page, the round 3 page. Checking only the shape would let any of them fill Send.

## Consequences

- A widget can draw anything and respond to clicks. It cannot read the cockpit's page, read or write the sidecar's API, open a window or navigate the cockpit.
- The only thing a widget can change is the text beside Send on its own card, and Edwin reads that text before it is sent.
- A click in a widget moves the keyboard into the frame. The bar's keys and ⌘J do not reach the bar until Edwin clicks outside the frame. Send is a button, so a mouse click still finishes the answer.
- The bar repaints by replacing its HTML, which reloads the widget. A widget loses its own drawing state when the bar repaints, such as when another card arrives. The proposal is held by the cockpit and survives.
- Any later change to the widget's sandbox flags, the message's shape or the sender check is a security change under ADR-0042, and needs its own ADR.
- [[RISK-0008-The-Sandbox-Is-The-Only-Boundary]] gains one path out of the frame, which this ADR bounds to a text proposal that needs Edwin's click.

---
type: "[[adr]]"
id: ADR-0048
aliases: ["ADR-0048"]
title: "Tick several options now, and wait with A2UI forms"
status: accepted
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: "2026-12-29"
source:
  - "Edwin, 2026-12-29, in the bar on card 537c51a54737: 'Accept — option 1: Tick several options now (option 2): a question card can take more than one option, and A2UI waits until two real questions do not fit such a card'. His remark: 'I think the reason none of the agents have asked for these type of questions is because they could not show these type of questions, if the agent has more possibilities I assume it would use them.'"
  - "Edwin, 2026-11-26, on card 3c1a5d5e52fd ('Should the A2UI card for the bar get a design note and an ADR in PHASE-047 now?'), chose: 'Scaffold it: The planner writes a design note and a proposed ADR beside ADR-0046. No code is built until you accept the ADR.'"
  - "Edwin, 2026-12-29, in the terminal: 'yes, write the A2UI design note and draft decision'"
  - "[[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar]]: the count of real questions, the checked A2UI facts and the worked example"
decision: "Option 2. A question card learns to take several options, and a typed field when a real question needs one. The A2UI card waits until two real questions do not fit such a card. A question counts when it was asked, and also when an agent or Edwin says the card could not hold it. If the A2UI card is built, it is one new kind of card in the bar with the cockpit's own component list, and the safety rules in this note apply."
context: "An agent cannot put a form with typed fields in the bar. A2UI, Google's format for describing a screen in JSON, could fill that gap. In 537 real questions none was found that needed a form, while 18 asked for several options and the bar could take only one."
alternatives:
  - "Do nothing yet"
  - "Build the A2UI card now"
  - "The widget of ADR-0046 as the form"
  - "MCP elicitation's form format, or a format of our own, instead of A2UI"
consequences:
  - "Edwin can tick several options in the bar, and the note records exactly which."
  - "An agent still cannot send a form. It asks separate questions or files a widget."
  - "A2UI stays available, with its safety rules already settled, and is reopened when two real questions did not fit, including questions an agent says it could not ask."
decided_option: "2"
supersedes: ""
superseded: ""
amends: ""
related:
  - "[[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar]]"
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]"
  - "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
  - "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
  - "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
  - "[[REQ-0027-Every-Write-Guarded]]"
tags: [adr, bar, cards, agents, a2ui, security]
---

# Tick several options now, and wait with A2UI forms

## Context

An agent cannot put a form in the bar above the terminal. A form here means several fields of different types, such as a date, a number and a few ticks. A question card takes one option per question plus free text. A widget, an HTML page in a sandboxed frame, can only propose up to 500 characters of text ([[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer|ADR-0046]]).

**A2UI** is Google's format for this. An agent sends JSON that names components from a fixed list, called a **catalog**, and the app draws them with its own code. [[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar|DES-0019]] shows a card, checks the facts and lists the sources.

**The evidence that a form is needed is weak.** In 19 projects and two months, Edwin was asked 537 questions in the bar. No question was found that needed a form, and no agent filed a widget. The count has a blind spot: agents ask in the shapes they are given. Edwin said so when he decided: "I think the reason none of the agents have asked for these type of questions is because they could not show these type of questions, if the agent has more possibilities I assume it would use them." So the count shows that ticking several options is needed. It does not show that a form is not.

**The evidence for ticking several options is real but small.** 18 questions, in 10 projects, said any number of options may be chosen. The bar takes one. Six times Edwin typed the list by hand. Four times he picked one option, and the record cannot say whether he wanted more.

## Options

1. **Do nothing yet.** It costs nothing. Edwin keeps typing "1 and 2" when a question allows several options, and some records stay unclear.
2. **Extend the question card, and let A2UI wait.** A question can take several options now. A number or date field is added when a real question needs one. It is a small change to a card Edwin already uses, and it closes the gap that was measured. An agent still cannot mix fields, quotes and note links freely on one card.
3. **Build the A2UI card now.** An agent can send any form made from the cockpit's eight components. It costs a checker, eight drawn components, changes to how the bar handles typing, a skill for agents, and a format that is seven weeks old. Nothing found so far would use it.

## Decision

**Option 2.** A question card can take more than one option, and A2UI waits. Edwin decided this on 2026-12-29. [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] builds it.

A2UI is looked at again when **two real questions do not fit** the extended question card. A question does not fit when its answer needs something the card cannot hold, such as fields that depend on each other or text and fields mixed in an order that matters.

**A question does not have to be filed in that shape to count.** Agents never file a shape they cannot show, so waiting for one would wait forever. Any of these is one real question:

- An agent files the nearest question it can and says what it wanted. `cockpit ask --wanted` is for this, and [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] adds it.
- Edwin has to type an answer by hand because the card could not hold it.
- Edwin says that a question should have been a form.

A missing number or date alone does not count towards A2UI. It is the reason to add that typed field to the question card. No cases on the list means that nobody reported one. It does not prove that nothing is needed.

Each case is added to DES-0019 with its card ID. Two is the number at which project-os treats a problem as a pattern (`tools/instructions/DECISIONS.md`, "Provenance").

If A2UI is built then, these choices and the safety rules below hold:

| Choice | Decided | The alternative, and why not |
|---|---|---|
| Where | One new kind of card in the bar | Also on worker cards or in the overview: nobody has asked for it |
| Format | A2UI 1.0 | MCP elicitation, the form format of the Model Context Protocol: it is simpler and has text, numbers, dates and choices, but no quoted passage or note link between the fields. A format of our own: shorter, but undocumented outside this project |
| How much of A2UI | One `createSurface` message in, one answer out | The whole live protocol: a session gets the answer as its next prompt, so nothing is there to talk to while the card is open |
| Components | Our own catalog of eight | The basic catalog: it has buttons, images and functions, one of which opens web addresses, and the rules below forbid all three |
| Drawing | Our own small code | An official renderer: it needs Lit or React, and the cockpit's window has no framework and no bundler |
| Checking | Our own checker, with the official schemas in the tests | Google's Python package: it brings five dependencies to a sidecar that has five |
| Version | The schemas copied at a named commit | "1.0" alone: the schemas changed twice in December under that number |

## Safety rules

These rules hold for any card whose fields an agent describes. They become a requirement when such a card is built, and each one gets a test. This is not a rule-ADR yet, because there is no such card for a test to check.

1. **Only Edwin's Send answers the card.** No component can send, and no key typed in a field answers. *Test:* type `a`, `d`, `l`, `1` and Enter in every kind of field; the card stays open. ⌘⏎ stays Edwin's own shortcut for Send. An answer without the shell's signature is never recorded as Edwin's.
2. **An agent may never put these in a card:** a button, an action, a function call, a web link, an image, an icon, a style, a script, or a password field. *Test:* a card with any one of them is refused, and nothing is stored.
3. **A form is never an approval.** Sending it changes no permission prompt and no note status. *Test:* answer a form titled "Approve this command" while a prompt waits; the prompt still waits. The card's heading, written by the cockpit, always says an agent asks.
4. **An unknown component refuses the whole card.** The same holds for an unknown property, catalog or version. The error names the place, such as `/components/3/component`. *Test:* one unknown component among valid ones leaves no card. If a stored card holds a component the window does not know, the bar shows the title and "This card cannot be drawn here", without Send. Reply, Decline and Later remain.
5. **Text from an agent is never treated as HTML or Markdown.** That includes labels, options, units and starting values. Characters that reverse the direction of text are removed, as in ADR-0046. *Test:* `<img src=x onerror=alert(1)>` in each place shows as those characters and creates no element.
6. **Everything that is sent is on the screen.** Every value in the data belongs to exactly one drawn field, starting values included. *Test:* a value with no field, or with two, refuses the card.
7. **A card does not change after it is filed.** An agent withdraws it and files another. *Test:* a second message for the same card is refused, and the card on screen is unchanged.
8. **The limits are fixed, and going over one is refused, never cut:** 16 KB of JSON, 20 components, 8 fields, 9 options in a field, 120 characters in a label or option, 600 in a quote, 500 in a text answer. The text written into the note is at most 2,000 characters, the limit it has today; Send is off above that and says why. *Test:* each limit, at the limit and one over.
9. **The sidecar checks the answer again.** Types, required fields, lowest and highest values, and options must match the card. *Test:* a wrong value posted directly is refused, the card stays open and the note is unchanged.
10. **A note link opens only a note of this project.** *Test:* an unknown ID, a path and a web address are refused.
11. **A form never lapses into an assumption.** Unlike a question, it waits until it is answered or withdrawn. *Test:* a form older than 24 hours is still open.

**One thing no test can stop.** An agent can write "type your password" as the label of a text field. The card therefore says, in the cockpit's own words, that the answer is saved in the note.

## Alternatives

- **Option 1, not taken.** It is a fair choice, since the harm is small. Option 2 is better because the missing ticks already made four records unclear.
- **Option 3, not taken now.** The design is sound, but its first user does not exist. Building it now means guessing which components are needed, on a format that still moves.
- **A widget as the form, rejected.** It can draw one today, but its answer is a line of text the cockpit cannot check. The page also belongs to the agent.

## Consequences

- Edwin can tick several options. The note and the agent get exactly the ones he ticked.
- [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] in PHASE-047 builds it, with five tasks. It adds no dependency.
- An agent that wants a form still has to split it into questions or file a widget.
- Agents can say what they wanted and could not ask. `--wanted` stores it, and somebody still has to count it and add the real cases to DES-0019. Claude Code's own question dialog has no field for it, and most cards come from that dialog.

If the A2UI card is built later:

- [[DES-0018-One-Way-To-Answer-What-Waits-On-You|DES-0018]] gets an eighth kind of card. Its five answers stay, with Send as Accept.
- ADR-0046 and [[ADR-0042-What-May-Be-Framed|ADR-0042]] stay as they are, because no frame is involved. The keyboard stays in the bar.
- The cockpit follows only part of A2UI and must not be described as an A2UI renderer.
- A new risk note is needed for the copied format, and a requirement for the safety rules.

No conflict was found with [[REQ-0026-Only-Human-Owned-Transitions|REQ-0026]] (only a person makes a person's decision) or [[REQ-0027-Every-Write-Guarded|REQ-0027]] (every write is guarded). Rules 1, 3 and 9 apply them to a form.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> What should the cockpit get for questions that one option cannot answer?
> → Accept — option 1: Tick several options now (option 2): a question card can take more than one option, and A2UI waits until two real questions do not fit such a card (proposed); I think the reason none of the agents have asked for these type of questions is because they could not show these type of questions, if the agent has more possibilities I assume it would use them.

---
type: "[[design]]"
id: DES-0019
aliases: ["DES-0019"]
title: "A form an agent describes in A2UI, drawn in the bar"
role: proposal
status: draft
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source:
  - "Edwin, 2026-11-26, on card 3c1a5d5e52fd ('Should the A2UI card for the bar get a design note and an ADR in PHASE-047 now?'), chose: 'Scaffold it: The planner writes a design note and a proposed ADR beside ADR-0046. No code is built until you accept the ADR.'"
  - "Edwin, 2026-12-29, in the terminal: 'yes, write the A2UI design note and draft decision'"
asset: ""
implements: []
supersedes: ""
superseded_by: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
related:
  - "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"
  - "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]"
  - "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
  - "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
  - "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
  - "[[REQ-0027-Every-Write-Guarded]]"
  - "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
tags: [design, bar, cards, agents, a2ui]
---

# A form an agent describes in A2UI, drawn in the bar

This note shows what an A2UI card would look like in the bar above the terminal, what it would cost, and whether anything has needed one. The A2UI card is not built. On 2026-12-29 Edwin chose a smaller step first in [[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI|ADR-0048]]: a question card can take several options ([[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]]). A2UI waits, so this note stays a draft.

**A2UI** is a format from Google. An agent sends JSON that names components from a fixed list, and the app draws them with its own code. A **catalog** is that fixed list.

## Problem

An agent cannot put a form in the bar. A form here means several fields of different types, such as a date, a number and a few ticks, checked before they are sent.

Two things come close today:

- **A question card** offers up to nine options per question, with a note box under each question. It takes one option per question. Anything else is typed as free text, and nothing checks it.
- **A widget** is an HTML page the agent wrote, shown in a sandboxed frame ([[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer|ADR-0046]]). It can draw a form, but it can only propose up to 500 characters of text.

## Has anything needed it?

**No question found so far needed a form. A smaller thing was needed 18 times: ticking more than one option.**

Counted on 2026-12-29 in `.cockpit/cards.json` of all 19 projects under `~/Dev/repos` that have one. The cards run from 2026-10-29 to 2026-12-29.

| What was counted | This project | All 19 projects |
|---|---|---|
| Cards filed | 34 | 318 |
| Question cards | 27 | 298 |
| Questions on those cards | 28 | 537 |
| Widget cards | 0 | 0 |
| Questions that allow several options | 0 | 18 |

- **Several options.** Claude Code's question dialog can ask for more than one option. The bar cannot take more than one, so the plugin adds the words "(any number may be chosen)" to the question (`dialogCard` in `desktop/plugin/claude-code/hooks/register.ts`).
- **What Edwin did with those 18.** He answered 14. In six he typed the list himself, such as "All of the above" or "1 and 2". In four he picked one option and wrote nothing, so the record cannot say whether he wanted only that one. The other four were declined in words, rejected in words, or answered with a remark.
- **Dates, numbers and mixed fields.** None found. This was checked by reading every answer that carries words (103), the 18 above, and the 35 questions whose text mentions a number, size, order or time. The other questions were counted, not read one by one.
- **The decision records.** The answers recorded in `docs/` since 2026-10-29 are options, yes or no, or a remark. None is a set of typed values.
- **Widgets.** No card in any project is a widget. Under `docs/`, only the notes that define or test the widget's proposal message mention it.

**This count has a blind spot.** Agents ask in the shapes they are given. A question that wanted a form was probably split into options before anyone saw it, so the count can miss a need. Edwin said the same when he decided: "I think the reason none of the agents have asked for these type of questions is because they could not show these type of questions, if the agent has more possibilities I assume it would use them."

So zero filed questions of a kind is not evidence that nobody needs it. [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] gives agents a way to say it: `cockpit ask --wanted "a date"` stores on the card what it could not hold. The feature note has the command that counts them. Questions from Claude Code's own dialog, 266 of 301 question cards on 2026-12-29, have no field for it.

### Questions that did not fit

ADR-0048 reopens A2UI at two real questions. Its "Decision" says what counts. Add each one here with its date, project, card ID and what was missing. A lone number or date is noted too, but leads to a typed field on the question card.

None yet.

## What the card would be

One new kind of card, `a2ui`, beside today's seven. It would be used in the bar and nowhere else.

1. The agent files the card with `cockpit ask --json`, as it can file any card. The card still names its note and passage.
2. The sidecar checks the JSON. A mistake refuses the card and tells the agent which field is wrong.
3. The bar draws each component with the cockpit's own code. There is no frame and no HTML from the agent.
4. Edwin fills in the fields and presses the cockpit's Send. Reply, Decline and Later stay.
5. The sidecar checks the values again, writes them into the note in words, and sends the words and the JSON to the session that asked.

### The component list

Eight components, and no button, link, image, icon, script or function:

| Component | What Edwin sees |
|---|---|
| `Stack` | The other components, one under the other |
| `Text` | A line of plain text |
| `Quote` | A quoted passage |
| `NoteLink` | A note's ID and title, which opens it above the bar |
| `TextField` | A text box |
| `NumberField` | A number, with an optional unit, lowest and highest value |
| `DateField` | A date, with an optional first and last day |
| `ChoiceField` | Up to nine options, one or several |

Every field has a required `label`. The sentence in the note is built from it.

## Worked example

This question is made up, because no real one was found. An agent asks when Edwin will walk a release test, on which devices, and for how long.

### What the agent sends

```json
{
  "note": "REL-0001",
  "kind": "a2ui",
  "title": "When do you want to walk the release test?",
  "payload": {
    "a2ui": {
      "version": "1.0",
      "createSurface": {
        "surfaceId": "release_walk",
        "catalogId": "project-os-cockpit:bar-cards/1",
        "components": [
          {"id": "root", "component": "Stack", "children": ["why", "source", "day", "devices", "minutes", "remark"]},
          {"id": "why", "component": "Quote", "text": "The release test needs one sitting per device."},
          {"id": "source", "component": "NoteLink", "note": "REL-0001"},
          {"id": "day", "component": "DateField", "label": "Day", "first": "2027-01-04", "value": {"@path": "/day"}},
          {"id": "devices", "component": "ChoiceField", "label": "Devices", "several": true,
           "options": [{"value": "mac", "label": "Mac"}, {"value": "tablet", "label": "Tablet"}, {"value": "phone", "label": "Phone"}],
           "value": {"@path": "/devices"}},
          {"id": "minutes", "component": "NumberField", "label": "Longest sitting", "unit": "minutes", "min": 15, "max": 240, "value": {"@path": "/minutes"}},
          {"id": "remark", "component": "TextField", "label": "Remark", "required": false, "value": {"@path": "/remark"}}
        ],
        "dataModel": {"day": "", "devices": ["mac"], "minutes": 60, "remark": ""}
      }
    }
  }
}
```

`{"@path": "/day"}` ties a field to a value in `dataModel`. The agent's starting values are there too. The JSON follows the published 1.0 shape by reading; it has not been run through a schema checker.

### What Edwin sees in the bar

```text
+----------------------------------------------------------------------------+
| An agent asks you to fill in a form              REL-0001                  |
| When do you want to walk the release test?                                 |
|                                                                            |
|   | The release test needs one sitting per device.                         |
|   REL-0001  The human has levers                                           |
|                                                                            |
|   Day               [ 6 January 2027 ]                                     |
|   Devices           [x] Mac   [x] Tablet   [ ] Phone                       |
|   Longest sitting   [ 90 ] minutes   (15 to 240)                           |
|   Remark            [                              ]   not required        |
|   Your answer is saved in REL-0001.                                        |
|                                                                            |
|   [ Send ]          Reply    Decline    Later                              |
+----------------------------------------------------------------------------+
```

Send stays off until every required field has a valid value. The line beside a wrong field says what is wrong.

### What is written into the note

```markdown
> [!note] Answered in the bar, asked by agent:claude — 2027-01-04 (user:edwin)
> When do you want to walk the release test?
> → Accept — Day: 6 January 2027; Devices: Mac, Tablet; Longest sitting: 90 minutes; Remark: left empty
```

This is the line the cockpit writes today, with one new part: each field as its label and value. The session that asked also gets `{"day": "2027-01-06", "devices": ["mac", "tablet"], "minutes": 90, "remark": ""}`.

## What A2UI is, checked on 2026-12-29

- **Version and licence.** Google announced 1.0 on 2026-11-11 as the first stable version. The licence is Apache 2.0.
- **The number 1.0 does not name one fixed text.** The repository has no tag for it. The published JSON schemas changed again on 2026-12-15 and 2026-12-18 under the same number. A copy must therefore record the commit it came from. The latest commit read here is `ab63c1936ed38aac533eca2bcbb4d9bc53e728bd`.
- **1.0 breaks 0.9.** Bindings are now written `@path` and the `theme` field is gone. The evolution guide warns against a blanket find and replace.
- **One message is enough.** Since 1.0, `createSurface` may carry the components and the starting data together.
- **Your own catalog is allowed.** It can replace Google's basic one. Its ID is a plain string that need not lead anywhere.
- **Input is local until something is sent.** A field writes to the app's copy of the data. In the standard, a button the agent placed then sends an `action` message to the agent.
- **Official web renderers need a framework.** The Lit one depends on Lit, zod and two signals packages, and markdown-it is optional. The React one needs React, zod and markdown-it. No listed renderer is plain JavaScript.

## What it means for the cockpit

**The cockpit would use half of the standard.** Its own Send button answers the card, so there is no agent button and no standard `action` message. It would also refuse messages that a full A2UI renderer must accept, such as unknown extension data. The cockpit could not call itself an A2UI renderer. What it gains is a published way to write the components and their data.

**The sidecar cannot run the official schemas as it is.** Python has no JSON schema checker built in, and the sidecar has five dependencies, none of which is one. The schemas also use a pattern (`\p{XID_Start}`) that Python's own `re` module rejects. Google's Python package brings five more dependencies. A checker written for these eight components is smaller, with the official schemas used in the tests.

**The bar needs three changes in shared code**, besides the new files:

- **Typing.** A kind may have one text box today (`data-bar-kind-text` in `renderer.ts`). In any other input, the letter `a` would answer Accept. Several fields need the same protection.
- **Repainting.** The bar redraws by replacing its HTML. It puts the text cursor back only for its own two boxes. Every new field needs that too, or typing is interrupted.
- **Size.** The store cuts titles and options to length, but keeps `payload` as sent. The only limit there is 2 MB for the whole request.

**The note has room for 2,000 characters per answer.** That includes the question. Send must stop before that, or the write fails.

**The agent has to know the eight components.** The list goes in a skill, loaded only when an agent wants a form. A refused card names the wrong field, so the agent can correct it.

## What the first recommendation got wrong

The recommendation of 2026-11-26 was the starting point. These parts did not hold:

- **"Each of the seven kinds is written twice."** Seven kinds is right. Five of them have a Python module and a TypeScript file. Triage has only a Python module, and a question has neither, because it is built into the bar.
- **"There is no frame, so a repaint does not lose typed text."** Having no frame does not give that; the code must do it. A widget also keeps its frame now when its own card is redrawn ([[TASK-0790-The-Reviews-Findings-On-The-Widget-In-The-Bar-Are-Fixed|TASK-0790]]).
- **"Nothing the agent wrote can press Send."** This holds only with our own catalog. The basic one has a button, and functions that run in the app.
- **"The sidecar checks each card against the official schemas."** Not without new dependencies, as above.
- **"Pin 1.0."** That is not precise enough; pin a commit.
- **"The official renderer needs Lit, zod and markdown-it."** Lit and zod, yes. In the Lit renderer markdown-it is optional.
- **"The record in the note is a sentence."** For several questions it is already a numbered list. A label per field is still needed.
- **"The next step is a trial on a real question."** Two months of cards offer no such question. They do show the missing ticks.

These parts held: the release date, the licence, the break from 0.9, the 500 characters, the renderer without framework or bundler, and the thin evidence of need.

## Where else it could go

- **The bar's seven kinds:** no change. Move one only if the first card works and that kind gains from it.
- **A block on a worker card:** not now. Nobody has asked for it.
- **Permission prompts:** never. An agent must not lay out its own approval.
- **The overview, the home window, the quiet line and the plugin's panes inside Claude Code:** no.

## What would be built after a decision

Edwin took option 2 of ADR-0048. Nothing is planned for the A2UI card.

- **Now, option 2:** [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]], with five tasks and one acceptance check. A question can take several options in the store, the bar, the question dialog and `cockpit ask`, and an agent can say what the card could not hold. Option 2 is built (2026-12-29); Edwin's check TST-0130 and the independent review are still open.
- **Later, if A2UI is reopened:** one requirement with the safety rules of ADR-0048, and one feature with five tasks: the catalog and the checker; the fields in the bar with typing and repainting; the answer in the note and in the message; the skill; and tests with hostile cards. One acceptance check and an independent review.

Either one updates [[cockpit-capability-register]].

## Open questions

None. Edwin answered both on 2026-12-29: ticking several options comes first, and two real questions that do not fit reopen A2UI.

## Sources

All read on 2026-12-29.

- Announcement: https://developers.googleblog.com/a2ui-10-build-delightful-fast-reliable-agentic-experiences/
- Specification: https://a2ui.org/specification/v1.0-a2ui/ and https://github.com/a2ui-project/a2ui/blob/main/specification/v1_0/docs/a2ui_protocol.md
- Changes from 0.9: https://github.com/a2ui-project/a2ui/blob/main/specification/v1_0/docs/evolution_guide.md
- JSON schemas and their history: https://github.com/a2ui-project/a2ui/commits/main/specification/v1_0/json
- Version status: https://a2ui.org/specification/versions.json
- Licence: https://github.com/a2ui-project/a2ui/blob/main/LICENSE
- Catalogs: https://a2ui.org/concepts/catalogs/ and https://a2ui.org/guides/defining-a-catalog/
- Basic catalog: https://github.com/a2ui-project/a2ui/blob/main/catalogs/basic/v1/catalog.json
- Renderers: https://a2ui.org/ecosystem/renderers/, and the `package.json` files under https://github.com/a2ui-project/a2ui/tree/main/typescript/renderers
- Python package: https://github.com/a2ui-project/a2ui/blob/main/python/a2ui_core/pyproject.toml
- MCP elicitation, the alternative format in ADR-0048: https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation

## Revisions

- 2026-12-29 — First version, written with ADR-0048.
- 2026-12-29 — Edwin chose option 2. A question an agent says it could not ask now counts, and a list for such questions was added.

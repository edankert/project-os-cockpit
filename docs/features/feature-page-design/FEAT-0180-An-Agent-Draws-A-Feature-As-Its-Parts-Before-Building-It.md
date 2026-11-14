---
type: "[[feature]]"
id: FEAT-0180
aliases: ["FEAT-0180"]
title: "An agent draws a feature as its parts before building it — screens or the steps of a flow, with what it touches, accepted or sent back one part at a time"
status: backlog
phase: "[[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]"
owner: user:edwin
created: 2026-11-14
updated: 2026-11-14
source:
  - "Edwin 2026-11-14: 'having some better UX/design capabilities per feature would really be helpful showing the features functionality'"
  - "Edwin 2026-11-14: 'it should be possible to describe a process or flow or describe a feature in a high level diagram or picture instead to make it imediately clear to me what it is going to do and what it impacts'"
  - "Mock-up, boards 1 and 4: https://claude.ai/artifact/ND7X9FmvidGyjbgk985NuD (private to Edwin; invented example)"
goal: "Before a feature is built, its page shows a drawing of what it will do, as screens or as the steps of a flow, with the planned checks under each part and a list of what it reads, changes and leaves alone, and Edwin accepts it or comments on one part in the bar."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
related:
  - "[[FEAT-0179-A-Finished-Feature-Opens-On-Its-Parts-And-Their-Checks]]"
  - "[[FEAT-0181-A-Designed-Part-Turns-Into-A-Built-Part-As-The-Work-Lands]]"
  - "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
  - "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
---

# An agent draws a feature as its parts before building it

**Not started and not accepted.** This is the Designed stage of [[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]. It is the feature that adds something new to the record: a feature's list of parts.

## Goal

A feature's page, before any work, opens on a drawing. The drawing is one of two kinds. **Screens**: the feature's screens in the order a user meets them, drawn as wireframes. **A flow**: the steps of a process in order, with a branch where one can fail. Under each part are the checks that will prove it, and a check only Edwin can run says so. A second section, "What it touches", has three lists: what the feature reads, what it changes and what it leaves alone. The bar asks one question, whether this is the feature he wants. He accepts, or he comments on one part and that part is redrawn.

## Findings

- **A design round is already judged from the bar.** [[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]] shows a design and takes a verdict, and `design` is one of the card kinds in `src/project_os_cockpit/cards.py`. That round judges a `[[design]]` note. This feature would have it judge a feature's drawing. Whether the same card can carry a comment on one part was not read.
- **An agent may already put HTML in front of Edwin, and only propose with it.** [[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]] and [[ADR-0042-What-May-Be-Framed]] set the limits for a page an agent wrote. A wireframe an agent draws falls under the same limits.
- **The parts must be data, not a drawing.** If the agent hands over one free picture, a check and a comment have nothing to attach to, and the Building and Complete stages cannot show which part changed. So the agent supplies a list of parts, each with a name, one sentence and an optional drawing, and the cockpit lays them out. This is PHASE-048 decision D2.
- **Nothing in the record lists a feature's parts today.** A screen has a `[[surface]]` note with `kind`, `platforms`, `parent` and `gallery`. A step of a process has no note type at all. Where the list is written is decision D4, and the note templates start upstream in project-os-dev, so part of this feature is not this repository's to build.
- **A wireframe is a second picture of a screen.** A surface's `gallery` holds real pictures. A drawing made before the screen exists has no home there yet.
- **The mock-up shows a limit.** Two kinds cover a screen feature and a process feature. A change to how data is stored fits neither, and no board draws it (decision D3).

## Open questions

1. Where is the list of parts written: in the feature note, or as notes of their own? A step that is a note of its own can be covered by a check with `covers:` as it stands. A step that is a line in the feature note cannot, without a new way to name it.
2. What format is a wireframe: HTML the agent writes, or a picture file? The design-authoring skill prefers pictures. A picture cannot be redrawn by the cockpit at another width.
3. Who states "What it touches" at this stage? Recommended: the agent states it, in the vocabulary of screens and named stores, and [[FEAT-0182-A-Change-The-Design-Did-Not-Name-Shows-On-The-Features-Page]] later compares it with what changed.
4. Does accepting the drawing move the feature's status, or only record a verdict on it? No new status is in scope for the phase.
5. Is the drawing owed for every feature? PHASE-048 decision D6 recommends opt-in, with a warning and no block.
6. How does a comment on one part reach the agent? [[FEAT-0173]] already carries an answer back to whoever asked.

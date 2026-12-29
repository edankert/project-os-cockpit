---
type: "[[phase]]"
id: PHASE-045
aliases: ["PHASE-045"]
title: "The cockpit in layers — the first screen shows the least a person needs, and every flow shows more only on request"
status: active
order: 45
owner: user:edwin
created: 2026-09-17
updated: 2026-10-27
goal: "A person opening a project sees what needs them, what is in flight and how far the work has travelled on one screen of a few kilobytes, and reaches the design, build, verification and issue flows one layer at a time, with the record behind a fold. Opened as a place to refine that idea, not as a commitment to build it."
features:
  - "[[FEAT-0152-Home-First]]"
  - "[[FEAT-0153-Flows-As-Views]]"
  - "[[FEAT-0154-Subject-Threads]]"
  - "[[FEAT-0160-A-Draft-Window-Shows-What-Needs-You]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]"
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
  - "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
  - "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
  - "[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"
requirements: []
tasks: ["[[TASK-0646]]", "[[TASK-0647]]", "[[TASK-0648]]", "[[TASK-0697]]", "[[TASK-0698]]", "[[TASK-0699]]", "[[TASK-0702]]", "[[TASK-0703]]", "[[TASK-0704]]", "[[TASK-0705]]", "[[TASK-0706]]", "[[TASK-0707]]", "[[TASK-0708]]", "[[TASK-0709]]", "[[TASK-0710]]", "[[TASK-0711]]", "[[TASK-0712]]", "[[TASK-0713]]", "[[TASK-0714]]", "[[TASK-0715]]", "[[TASK-0716]]", "[[TASK-0717]]", "[[TASK-0718]]", "[[TASK-0719]]", "[[TASK-0720]]", "[[TASK-0721]]", "[[TASK-0722]]", "[[TASK-0723]]", "[[TASK-0724]]", "[[TASK-0725]]", "[[TASK-0726]]", "[[TASK-0727]]", "[[TASK-0728]]", "[[TASK-0729]]", "[[TASK-0730]]", "[[TASK-0731]]", "[[TASK-0732]]", "[[TASK-0733]]", "[[TASK-0734]]", "[[TASK-0735]]", "[[TASK-0736]]", "[[TASK-0737]]", "[[TASK-0738]]", "[[TASK-0739]]", "[[TASK-0740]]", "[[TASK-0741]]", "[[TASK-0742]]", "[[TASK-0743]]", "[[TASK-0744]]", "[[TASK-0745]]", "[[TASK-0746]]", "[[TASK-0747]]", "[[TASK-0748]]", "[[TASK-0749]]", "[[TASK-0750]]", "[[TASK-0751]]", "[[TASK-0808]]", "[[TASK-0809]]", "[[TASK-0810]]", "[[TASK-0811]]", "[[TASK-0812]]", "[[TASK-0813]]", "[[TASK-0814]]", "[[TASK-0815]]", "[[TASK-0847]]", "[[TASK-0848]]", "[[TASK-0850]]", "[[TASK-0851]]", "[[TASK-0852]]", "[[TASK-0855]]"]
issues: ["[[ISS-0328]]"]
design: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
related:
  - "[[DES-0015-The-Cockpit-In-Layers]]"
  - "[[DES-0016-Levels-Of-Abstraction]]"
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
  - "[[REFERENCE-ABSTRACTION-LEVELS-SCAN]]"
  - "[[REFERENCE-COCKPIT-LEVELS-INVENTORY]]"
  - "[[GLOSSARY]]"
  - "[[REFERENCE-FUTURE-COCKPIT-ENHANCEMENTS]]"
  - "[[DES-0001-Overview-Redesign]]"
  - "[[DES-0008-The-Returning-Human]]"
  - "[[ADR-0020-Obligations-Live-With-Their-Subject]]"
  - "[[ADR-0025-An-Owed-Row-May-Appear-Twice]]"
  - "[[ADR-0028-Work-Has-Three-Phases]]"
  - "[[PHASE-016-The-Overview-Answers-Questions]]"
  - "[[PHASE-026-The-Returning-Human]]"
  - "[[PHASE-030-Obligations-Go-Home]]"
  - "[[PHASE-034-Three-Phases-And-Publication-Is-The-Third]]"
tags: [layers, overview, navigation, design]
---

# The cockpit in layers

## Goal

A person opening a project sees four facts and one sentence: what needs them, what is in flight, whether an agent is working, and how far the work has travelled. Everything else sits one layer down, reached one click at a time, and the raw record sits behind a fold. The four flows the project already runs (design and review, implementation, verification, issue triage) keep their subjects, their verbs and their write paths; what changes is how much of each flow is on screen at once.

The design is [[DES-0015-The-Cockpit-In-Layers]], offered on 2026-09-17 and not yet accepted. **This phase exists so that design can be refined over time.** Edwin, 2026-09-17: *"I am not fully convinced, so document it in such a way that we can refine over time."* So its three option features are `backlog`, and its exit criteria are about decisions being made and recorded, not about screens being built.

**The phase is `active` since 2026-10-13 for one draft, and no design is accepted.** Edwin asked for a draft window beside the present one ([[FEAT-0160-A-Draft-Window-Shows-What-Needs-You]]). That is the route "How to refine this" calls trying one option without committing to the model. Both designs stay `proposed`, every decision in the table below stays open, and the three option features stay `backlog` until Edwin accepts a design and picks one.

**Why a phase.** The goal is stated without listing its parts, and the exit criteria are not "the tasks are done" (CLAUDE.md, "When to open a phase"). Three earlier phases shaped this surface and each answered one question: [[PHASE-016-The-Overview-Answers-Questions]] made every number lead somewhere, [[PHASE-026-The-Returning-Human]] gave the person who was away a digest, and [[PHASE-030-Obligations-Go-Home]] put every obligation in the view that owns its subject. This phase asks the question none of them did: how much should be on the screen at all.

## The idea, in one paragraph

Five layers of data. **L0, glance**: four facts per project on the rail square, the fleet page and a Dock badge. **L1, Home**: three cards (Needs you, In flight, Shipping), one line for "since you looked", the active phase as one row. **L2, flow**: four views, Design, Build, Verify, Issues, each listing subjects by state with finished work folded to a count. **L3, subject**: a feature, design, issue or release as a header card, a timeline of what happened and the note. **L4, record**: raw frontmatter, ledger, validator, sessions, commits, on demand. Each click adds one level. Measured on 2026-09-17, the first screen loads 772 KB here and 1.06 MB on your-trainer, while everything that needs a person fits in 1.1 KB. The design's Plate 1 is the table; its "four flows, layer by layer" table says what each flow shows at each layer.

## Scope

Three features, one per option in the design, in the order the design recommends. Each can ship alone and each can be declined alone.

- [[FEAT-0152-Home-First]] (option C): L0 and L1. The four facts on the rail and a Dock badge; Home replaces the overview's first screen; the overview's tiles, phases and history move under Record. Additive and reversible.
- [[FEAT-0153-Flows-As-Views]] (option A): L2. The navigator's modes become Home, Design, Build, Verify and Issues, each ordered by state with terminal groups folded and fetched on demand. Reopens part of [[ADR-0028-Work-Has-Three-Phases]] (see D2 below), so it opens on a decision.
- [[FEAT-0154-Subject-Threads]] (option B): L3. A subject page with a header card, a timeline and folded agent sessions; the sidebar lists subjects by recency and need. The largest renderer change, and possibly Deck's to build rather than this repository's.

- [[FEAT-0160-A-Draft-Window-Shows-What-Needs-You]] (a draft, none of the three options): a second window on the same sidecars with three areas, Needs you across all projects, Where we are for a phase, and The AIs. It is cut by who has to act, changes no page of the present window and performs no act; a row opens the present window. Planned 2026-10-13 on Edwin's decision of that day.

**DES-0017's build, accepted 2026-10-26.** Edwin accepted [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]] after four rounds on a design canvas: every page shows one note's context and a card per worker in the right pane, the left pane lists what waits on him under its phase, and each project card carries its own CI and workers. It is built by five features. DES-0017 takes no position on DES-0015's layers or DES-0016's levels and decides none of D1 to D16, so the three option features above stay `backlog`.

- [[FEAT-0166-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page|FEAT-0166]]: the right pane shows one note's context on every page.
- [[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane|FEAT-0167]]: a card per worker below the context, replacing the band above the terminal.
- [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For|FEAT-0165]]: what waits on Edwin sits under its phase, and a planned phase's items do not count. Moved here from [[PHASE-016-The-Overview-Answers-Questions|PHASE-016]] on 2026-10-26.
- [[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre|FEAT-0168]]: the overview lists the phases on the left and shows the workers in the centre. Replaces the cancelled FEAT-0164.
- [[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers|FEAT-0169]]: the project cards, the top bar and the footer.

Added 2026-12-29, after that build: [[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again|FEAT-0189]] shows on the worker card and the project card when each project's agent will need Edwin again.

### DES-0017's build order

Each step lands something that can be seen or tested on its own. A new data source comes before the pane that draws it.

1. TASK-0702: the right pane shows one note's context on every page (FEAT-0166).
2. TASK-0703: the worker cards; the band above the terminal goes (FEAT-0167). Waits on FEAT-0167 open question 2.
3. TASK-0704: the sidecar keeps each worker's to-do list (FEAT-0167). New data. *(Retired 2026-10-27 by TASK-0720: Edwin chose to infer the list from the notes.)*
4. TASK-0705: the tasks of each worker's feature as squares, with the overview's square; the sidecar names the note each worker is on (FEAT-0167).
5. TASK-0706: the sidecar names the next worker (FEAT-0167). New data.
6. TASK-0707: the fade and the dashed next card; FEAT-0167 proved.
7. TASK-0708: the context's finished rows fold; FEAT-0166 proved.
8. TASK-0697: each owed decision gets its phase, and a planned phase's rest (FEAT-0165). Its push line waits on FEAT-0165 open question 1.
9. TASK-0709: the overview's left pane lists the active phases (FEAT-0168).
10. TASK-0698: what waits on Edwin is drawn under its phase (FEAT-0165).
11. TASK-0699: FEAT-0165 proved.
12. TASK-0710: the overview's centre opens on Now, in detail; the old sections leave (FEAT-0168).
13. TASK-0711: Where the workers are (FEAT-0168).
14. TASK-0712: the sidecar groups the commits not pushed by feature (FEAT-0168). New data.
15. TASK-0713: Since the last push; FEAT-0168 proved.
16. TASK-0714: the shell gathers each project's health line (FEAT-0169). New data.
17. TASK-0715: the project cards (FEAT-0169).
18. TASK-0716: the top bar holds only pages and search (FEAT-0169).
19. TASK-0717: the footer; FEAT-0169 proved.

Steps 3, 5, 8, 14 and 16 depend on nothing and can be built earlier, for example while step 2 waits for Edwin.

Refining the design is in scope: a revision of [[DES-0015-The-Cockpit-In-Layers]] or [[DES-0016-Levels-Of-Abstraction]] is a commit against the note and its plates, logged in its Revisions section and in the refinement log below.

**A second design now sits beside the first.** [[DES-0016-Levels-Of-Abstraction]], offered 2026-09-20, cuts the same material by reader instead of by payload size: seven levels from the portfolio of thirteen projects down to the agent's tool calls, with A0 (portfolio), A4 (the ticket in full), A5 (evidence) and A6 (trace) added to DES-0015's five. It does not replace the three features; it adds a level above them and two below, plus a drill-down contract and an altitude control. Which of the two designs is the model is decision D6.

## Out of Scope

- Any new status, any new write path, any verdict written by a machine. Every button the design draws is a registry verb that exists.
- The panel and window architecture, the 2D desk and the glass field ([[project-os-deck#REFERENCE-SURFACE-ARCHITECTURE-OPTIONS]]). This phase changes payloads and pages, not the pane grammar. One exception, by Edwin's decision of 2026-10-13: the draft window of [[FEAT-0160-A-Draft-Window-Shows-What-Needs-You]] is a new window. The panes of the present window stay out of scope.
- The sidecar's own tablet HTML (mode 1). [[ADR-0010]] gates its parity on an authenticated write path.
- The Obsidian vault profile ([[ISS-0279]]).
- Repairing the record. Home will say "no run recorded" and "no surface note" where those are true; making them false is data work under [[ISS-0306]] and its kin, not presentation.

## Open decisions

D1 to D5 come from [[DES-0015-The-Cockpit-In-Layers]] and D6 to D10 from [[DES-0016-Levels-Of-Abstraction]], kept here because the phase owns them until each is decided. A decided one gets a date, Edwin's words, and where the decision was recorded (the design's Review section, or an ADR when it reopens an earlier ruling).

| id | question | the design recommends | status |
| --- | --- | --- | --- |
| D1 | Does Home replace the overview, or sit beside it? | replace; the overview's contents keep their pages under Record | open |
| D2 | Do the four flows become the navigation, and where does the publication ladder live? | Home, Design, Build, Verify, Issues, with commits and the release on Home's Shipping card and in Verify's "This release"; this narrows [[ADR-0028-Work-Has-Three-Phases]], which gave publication its own view, and needs an ADR | open |
| D3 | What does the Dock badge count? | the fleet's needs-you total (89 on 2026-09-17), because the badge is the only glance a person gets while the window is hidden | open |
| D4 | Is "Duplicate of" a triage disposition worth a button? | yes, as `declined` plus a `related:` link, no new status | open |
| D5 | Do agent sessions fold by default on subject pages while the strip stays live? | yes; the strip answers "is an agent working", the fold answers "what did it do" | open |
| D6 | Is the ladder cut by reader or by data, and does [[DES-0016-Levels-Of-Abstraction]] supersede [[DES-0015-The-Cockpit-In-Layers]] or stand beside it? | by reader, keeping DES-0015's budgets as consequences; supersede only on Edwin's word | open |
| D7 | Which mechanic puts the ladder on screen, and in what order? | pages first, then the altitude control, then a saved starting level | open |
| D8 | Does the portfolio level get its own screen, and what are its four facts? | yes: decisions owed, issues open, commits unpushed, risks open, with a movement dot taken from the focus item rather than from git | open |
| D9 | How far below the working level does this cockpit go — evidence, trace, or neither? | both, folded and reached only from a subject; the alternative is that the trace belongs to Deck or the terminal | open |
| D10 | Is the drill-down contract a rule with teeth (an ADR), so an unresolvable number is a defect? | yes; it fails the overview's Tests 1 / 90 tile immediately, which is the point | open |
| D11 | Which words do the designs use? Both drifted from the glossary: layer and level, Home and Overview, Design and Intent, flow and view, subject and ticket and note, Record as a level | the proposed vocabulary in [[GLOSSARY]], section "Proposed words for the levels": keep the built words, six levels named Fleet, Project, View, Note, Evidence, Trace | open |
| D12 | Does a level only hide things, or may it remove them? DES-0015 leaves no path to untyped Markdown, because the Library moves under a fold reached only from a feature or issue page | a level hides and never removes; everything reachable today stays within two clicks of the Project level; the Library stays a view; a workspace with no project-os notes opens on the Library. The check is [[REFERENCE-COCKPIT-LEVELS-INVENTORY]] | open |
| D13 | Are the plates redrawn before D1 to D10 are decided? They are mostly rows of text, show zeros on the fleet tiles, and put the note ID before the title | yes: one kind of picture per level, the title before the ID, zeros not drawn, one real item followed from Fleet to Trace | open |
| D14 | Does the Fleet level live in the left pane's Needs you panel instead of on a page of its own? | yes: the panel already has one card per project that waits on you; it grows to show owed counts by verb, with projects owing nothing folded to one line, and `~agents` stays as its full page. This replaces D8's recommendation of a separate screen | open |
| D15 | Do the levels run left to right across the panes? | yes: the rail and Needs you panel are the Fleet, the navigator is the View, the centre is the Note, the right pane is its Evidence; before a pick, the centre shows a summary (the Overview for a project, a picture for a view), never a second copy of the navigator's list | open |
| D16 | Is the Project summary, or a view, a kanban board? | not by default. The Project summary is a strip of four flows with a count on each and the in-flight item placed on its flow. A view's state groups in the navigator are a board turned on its side; a board layout in the centre is optional for Features and Issues. Nothing is dragged, because a status changes only through a registry verb | open |

Edwin's stance on the whole, 2026-09-17: *"I am not fully convinced."* No decision above is presumed.

## Exit Criteria

Written so the phase can close on a refusal as honestly as on a build.

- [ ] The design this phase settles on — [[DES-0015-The-Cockpit-In-Layers]] or [[DES-0016-Levels-Of-Abstraction]], which is decision D6 — carries a verdict from Edwin in its frontmatter: `accepted`, or `changes-requested` followed by a revision that is then accepted, or `cancelled`. If cancelled, this phase closes as `superseded` by whatever note records the alternative, or `deferred` if there is none.
- [ ] D1 to D5 are each decided and recorded: in the design's Review section, or in an ADR where the decision narrows an accepted one (D2 narrows [[ADR-0028-Work-Has-Three-Phases]]).
- [ ] The layer budgets in the design's Plate 1 are measured on every repository the shell discovers, not only on this one and your-trainer, and the design's table is corrected where the fleet disagrees.
- [ ] Each of the three features is either built and tested, or declined with the reason in its own note. Declining one does not block the others.
- [ ] Whatever is built passes the design's ten-second test on Edwin's real data, recorded as an acceptance check: the person names the next decision, the in-flight item and the release blocker within ten seconds of opening a project, and the first screen loads under 50 KB.
- [ ] Nothing built adds a status, a write path or a machine-written verdict, and the capability register names every new or changed row.
- [ ] [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing|DES-0017]] is built: FEAT-0165 to FEAT-0169 are `done`, each with its acceptance check (TST-0101 to TST-0105) `passing`, and the capability register names every row they added, changed or retired. Added 2026-10-26.
  - 2026-10-27: **FEAT-0165 is built** ([[CHG-20261027-Needs-You-By-Phase-Is-Built]]): its nine criteria are proved in its Verification section and the register rows are current. It stays `doing` until Edwin walks TST-0101, now `active`, and the independent review is done. FEAT-0166 and FEAT-0167 are in the same state with TST-0102 and TST-0103.
- [ ] Every row of [[REFERENCE-COCKPIT-LEVELS-INVENTORY]] has a home in the settled design, or a decision recorded that retires it. Nothing is lost by omission.

## How to refine this

- **To change the proposal**, edit [[DES-0015-The-Cockpit-In-Layers]] or [[DES-0016-Levels-Of-Abstraction]] and its plates, add a line to its Revisions, and add a dated line to the log below saying what changed and why. One revision per commit.
- **To raise a question**, add a row to Open decisions with a new id and leave its status `open`.
- **To decide something**, fill the status column with the date and Edwin's words, and record it where the table says.
- **To try one option without committing to the model**, move that feature to `planned` and set `focus.feature`; the phase becomes `active` with it. The other two stay `backlog`.
- **To give up on it**, cancel the design and close this phase as `deferred` or `superseded`; the measurements in the design stay true either way.

## Refinement log

- 2026-10-26 — A third design, [[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]], was drawn over four rounds on a design canvas and **accepted** by Edwin the same day: *"I am happy, please write up the design and then split up the build into tasks."* It began from *"I need to have more information about what is happening now, I mean really around what notes the agents are working on"*. It is narrower than DES-0015 and DES-0016. It gives every page the same right pane: one note's context, with one card per worker below it. It moves what waits on you under its phase in the left pane, and moves CI, workers and permission prompts onto the project cards. It decides none of D1 to D16. It bears on D1, since the overview's first screen changes, and on D11, since it keeps today's words.

- 2026-10-13 — Edwin, after the cockpit's capabilities were sorted by who has to act ([[project-os-dev#REFERENCE-COCKPIT-SIMPLIFICATION-SORT]]): *"a new window beside the present one, keep the sidecar ... can we do this as a draft solution for now and probably best to do this in the cockpit project for now."* [[FEAT-0160-A-Draft-Window-Shows-What-Needs-You]] is planned with three tasks, and the phase moves to `active` for it. No design is accepted and no decision D1 to D16 is made. The draft bears on D1 (it sits beside the overview, in its own window), on D8 and D14 (it gives all projects a screen of their own) and on the Out of Scope line about windows, which now names the exception. Several sessions per project, a branch or copy per session and the runner are later steps, not work in this phase yet.

- 2026-09-27 — Edwin reviewed DES-0015 and raised three concerns: *"the terminology is shifting from what was defined initially and I am not sure I am fully happy with or know exactly what is going anymore"*; *"some of the functionality would be removed if we would implement this, for instance the opportunity to read none project-os type tickets stored in the docs area"*; and *"a lot of the layers can do with a little more changes to the graphics to make them more easily to digest"*. He then asked whether the fleet could live in the left pane's Needs you panel, whether the project view is a kanban board, and whether the left pane could hold the high-level view with more detail to the right. Recorded as D11 to D16. A vocabulary proposal was added to [[GLOSSARY]] and the inventory [[REFERENCE-COCKPIT-LEVELS-INVENTORY]] written; it found four real losses (Library with its pins, Publication, the platform filter, backlinks under option B) and six things neither design mentions. It also corrects the first review: the shell shows seven view buttons, not nine. The designs and their plates are not revised yet; that waits for D11. The phase's own goal and headings still say "layer" for the same reason.

- 2026-09-20 — Second design offered, [[DES-0016-Levels-Of-Abstraction]], after Edwin: *"the project-os-cockpit is now too complex, it shows way too much information … ideally you want to provide different levels of abstraction instead, where each level of abstraction gets you closer to the real content, the full ticket content."* It re-cuts DES-0015's material by reader rather than by payload size and extends it in both directions: a portfolio level above (thirteen projects as thirteen states) and evidence and trace levels below the one anyone needs to build with. Seven plates, measured across all thirteen repositories on 2026-09-20; the market scan behind it is [[REFERENCE-ABSTRACTION-LEVELS-SCAN]]. Five decisions added, D6 to D10. Nothing built; no feature moved; focus unchanged.

- 2026-09-17 — Opened as `planned` on Edwin's instruction: *"Document this fully as a new phase. (I am not fully convinced, so document it in such a way that we can refine over time)."* The design was offered the same day with seven mockup plates and four as-built captures, measured against this repository and your-trainer. Three features scaffolded at `backlog`, one per option. Nothing built. Focus stays on TASK-0631, which belongs to another session.

## Notes

- The first thing to refine is probably the L1 card set. The design chose three cards (Needs you, In flight, Shipping) from the four facts; a fourth card for the active phase was folded to one row. If the fleet's repos without releases make the Shipping card mostly empty, it should collapse to the commits line, and that is a design revision rather than a feature change.
- The design's option B may belong in Deck. If Edwin decides so, [[FEAT-0154-Subject-Threads]] is `superseded` by a Deck note and this phase's scope shrinks to C and A without changing its goal.
- Yesterday's reference note, [[REFERENCE-FUTURE-COCKPIT-ENHANCEMENTS]], lists seven proposals from the same walk; this phase adopts proposals 1, 2, 5 and 6 through the design and leaves 3, 4 and 7 where they are.

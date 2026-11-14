---
type: "[[phase]]"
id: PHASE-048
aliases: ["PHASE-048"]
title: "A feature is judged from a picture of its parts — designed, building and complete on one page, with its checks under the part they prove"
status: planned
order: 48
owner: user:edwin
created: 2026-11-14
updated: 2026-11-14
goal: "Edwin judges a feature from a picture of what it does and what it touches, before it is built, while it is built and when it is finished, without opening the text of its notes. Opened as a place to refine that idea, not as a commitment to build it."
features:
  - "[[FEAT-0179-A-Finished-Feature-Opens-On-Its-Parts-And-Their-Checks]]"
  - "[[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]]"
  - "[[FEAT-0181-A-Designed-Part-Turns-Into-A-Built-Part-As-The-Work-Lands]]"
  - "[[FEAT-0182-A-Change-The-Design-Did-Not-Name-Shows-On-The-Features-Page]]"
  - "[[FEAT-0183-A-Check-Says-Whether-A-Test-A-Delegate-Or-You-Proved-It]]"
requirements: []
tasks: []
issues: []
related:
  - "[[PHASE-045-The-Cockpit-In-Layers]]"
  - "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
  - "[[DES-0016-Levels-Of-Abstraction]]"
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0154-Subject-Threads]]"
  - "[[FEAT-0147]]"
  - "[[FEAT-0066]]"
  - "[[ADR-0037]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
tags: [feature-page, design, verification, abstraction]
---

# A feature is judged from a picture of its parts

## Goal

Edwin judges a feature from a picture of what it does and what it touches. He sees the picture three times: before the feature is built, while it is built and when it is finished. He does not open the text of the feature's notes to decide.

**No design is accepted and nothing is scheduled.** Edwin, 14 November 2026: *"Create the corresponding Cockpit features/phase to possibly implement this. I am not a hundred percent convinced just yet ..."* So the phase is `planned`, its five features are `backlog`, and its exit criteria are about decisions being made and recorded. [[PHASE-045-The-Cockpit-In-Layers]] was opened the same way on 17 September 2026.

**Why a phase.** The goal is stated without listing its parts, and the exit criteria are not "the tasks are done" (CLAUDE.md, "When to open a phase"). It is not folded into PHASE-045 because that phase asks how much is on the screen, and this one asks what a person looks at when he judges a feature.

## Where this came from

The idea came out of a conversation in the `articles` repository on 14 November 2026, about a conference talk that never said how large a change or a check should be. Edwin's concern was his own: *"I am still struggling a bit with the validation/verification aspects for these changes, the abstraction level for a human and the way the changes are presented to a human."*

Three statements of his shape the phase.

1. A proposal must not hand him more work. *"I am a little concerned that by introducing this we would end up with more work for me (i.e. moving the abstraction layer down further instead of moving it up) the further the abstraction layer is closer to the code the more difficult it becomes to make progress."*
2. The unit is the feature, shown in three stages. *"I like to do this at the feature level and I think having some better UX/design capabilities per feature would really be helpful showing the features functionality, also then showing the features progress as it is implemented and then showing the feature completed with all its created screens and checks and possibly checks needed from me."*
3. The picture is not always a screen. *"It doesn't need to be a screen or a widget or anything visible, it should be possible to describe a process or flow or describe a feature in a high level diagram or picture instead to make it imediately clear to me what it is going to do and what it impacts."*

The mock-up is six boards on a design canvas outside this repository: https://claude.ai/artifact/ND7X9FmvidGyjbgk985NuD. The page is private to Edwin's claude.ai account. Its example app, features and numbers are invented. It was not drawn in the cockpit's own design round, and it is not a `[[design]]` note here (decision D1).

## The idea, in one paragraph

A feature has **parts**. A part is one screen, or one step of a process. The feature's page opens on a picture of its parts in the order a user or the system meets them. Under each part are the checks that prove it. The page has three stages, and the cockpit works out which one applies. At **Designed**, every part is a drawing and every check is planned; the bar asks whether this is the feature Edwin wants. At **Building**, a drawn part becomes a built part as the work lands, and nothing waits on him. At **Complete**, every part is real, every check says who proved it, and the only checks listed for Edwin are the ones no machine could run. A part that changed without being in the design is drawn in amber. A second section, "What it touches", lists what the feature reads, what it changes and what it leaves alone.

## The rule the idea rests on

A new signal goes to a machine first. It reaches Edwin in one of three forms only: a rule he sets in advance, an exception written in his own vocabulary, or a sample he spot-checks. Edwin agreed to this rule in the same conversation. It is not recorded as a decision here (decision D9).

Two consequences follow. The page never names a file, a commit or a task. And "more to look at" is a defect of any feature below, not a cost to accept.

## Scope

Five features. Each can ship alone and each can be declined alone. They are listed in the order recommended for trying them, which is not the order of the stages.

- [[FEAT-0179-A-Finished-Feature-Opens-On-Its-Parts-And-Their-Checks]]: the Complete stage, read-only, for a feature whose screens already have notes and pictures. Recommended first because it needs no new data and no new habit from an agent.
- [[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]]: the Designed stage. The agent draws the feature as screens or as a flow, states what it touches, and Edwin accepts it or comments on one part in the bar.
- [[FEAT-0181-A-Designed-Part-Turns-Into-A-Built-Part-As-The-Work-Lands]]: the Building stage. The page shows how many parts are built and how many checks are proven.
- [[FEAT-0182-A-Change-The-Design-Did-Not-Name-Shows-On-The-Features-Page]]: the amber part. The cockpit compares what the design named with what changed, and reopens the checks of a screen marked costly.
- [[FEAT-0183-A-Check-Says-Whether-A-Test-A-Delegate-Or-You-Proved-It]]: a delegate (an agent that judges a check in Edwin's place) records its result as its own, a share of those results is picked for Edwin to spot-check, and the page counts how often he agreed.

## Out of Scope

- A free canvas. An agent does not lay out the page. It supplies parts, and the cockpit draws them the same way every time (decision D2).
- Any new status. The three stages are derived from statuses and results that exist.
- A verdict written by a machine at a transition a person owns ([[REQ-0026-Only-Human-Owned-Transitions]]). FEAT-0183 records a delegate's result on a check; it does not let a delegate accept a feature.
- Pages above the feature: the project, the phase and the fleet. Those are [[PHASE-045-The-Cockpit-In-Layers]].
- Pictures for a task or a commit. The feature is the lowest level this phase draws.

## Open decisions

A decided one gets a date, Edwin's words, and where the decision was recorded.

| id | question | recommended | status |
| --- | --- | --- | --- |
| D1 | Is the mock-up redrawn as a `[[design]]` note in this repository, in the cockpit's own design round, before any feature starts? | yes; the canvas was drawn outside the cockpit, on an invented app, and nobody checked how it renders | open |
| D2 | Does the agent draw the picture freely, or choose a kind whose parts the cockpit knows? | choose a kind; a check and a comment need a part to attach to, and a free drawing has none | open |
| D3 | Which kinds of picture exist at first? | two: screens, and a flow of steps. A change to how data is stored fits neither and is not drawn yet | open |
| D4 | Where is a feature's list of parts written? | screens stay `[[surface]]` notes; steps are a list in the feature note. Not settled, and it decides how much of FEAT-0180 is template work upstream in project-os-dev | open |
| D5 | Is this the Subject level of [[DES-0016-Levels-Of-Abstraction]] for a feature, and what happens to [[FEAT-0154-Subject-Threads]]? | yes, it is that level for a feature; FEAT-0154's timeline sits under the picture, and its header card is replaced for features only | open |
| D6 | Does every feature owe a drawn design before it is built? | no; it is opt-in per feature, and a missing one warns and never blocks (INTENT.md, a gate on a judgment that cannot be automated) | open |
| D7 | What makes a part "built"? | a screen when a screenshot newer than its drawing exists; a step when every check under it has a result. Never the agent's own claim | open |
| D8 | Which screens are costly, and what does the mark do? | Edwin marks them once, on the screen's note; a change that touches one reopens its checks, and a question about it never lapses | open |
| D9 | Is "a new signal goes to a machine first" recorded as an ADR? | yes, before FEAT-0182 or FEAT-0183 starts, because both add signals | open |
| D10 | What share of a delegate's passes is picked for Edwin? | 1 in 5 to start, his to change; the number that matters is how often he disagreed | open |
| D11 | Which feature is tried first? | FEAT-0179, on one real feature in one fleet repository | open |

## Exit Criteria

- [ ] D1 is decided, and if a design note is written it is accepted or declined.
- [ ] Each of FEAT-0179 to FEAT-0183 is started, declined or moved, with Edwin's words recorded.
- [ ] One of the five is built and used on a real feature, and Edwin has said whether he judged that feature from the picture without opening its note.
- [ ] D9 is decided, so the rule is either a decision record or dropped from this note.

## How to refine this

- Change the mock-up first. A board on the canvas costs minutes; a feature note costs a session.
- Decline a feature alone. Set it to `declined` with Edwin's words; the other four do not depend on it, except that FEAT-0181 and FEAT-0182 need the list of parts FEAT-0180 introduces.
- Try one without accepting the rest. FEAT-0179 reads data that exists and writes nothing.
- When Edwin decides a row of the table, record it here and run the full scaffold for the feature it unblocks (`tools/skills/feature-scaffold/SKILL.md`). Until then each feature is its note only.

## Notes

- Written from the `articles` repository session of 14 November 2026. The cockpit's notes, decisions and parts of its source were read; nothing was run. Each feature's Findings section says which facts were read from code and which were only read from notes.
- No risk scan trigger applies yet: no dependency, configuration, path or long-running step is added by five backlog notes. The scan is owed when a feature starts.

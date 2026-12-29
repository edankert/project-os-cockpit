---
type: "[[design]]"
id: DES-0017
aliases: ["DES-0017"]
title: "Every page shows what each worker is doing and which notes it touches, the left pane lists what waits on you under its phase, and each project card carries its own CI and workers"
role: proposal
status: accepted
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-12-29
source:
  - "Edwin 2026-10-26, opening the redesign: 'Not happy with the updates, I don't get the right information anymore, things need to be simpler as discussed there is too much information on the screen (text is not neccesarily the right way to present things). but I need to have more information about what is happening now, I mean really around what notes the agents are working on. I want to redesign this.'"
  - "Four rounds of mock-ups on a design canvas the same day, with Edwin's comments on each board: https://claude.ai/artifact/MeAaVioiCc7bWvhrp5TyMD (private to Edwin). Round 4 is the accepted one; rounds 1 to 3 stay on the canvas as history."
  - "Edwin 2026-10-26, accepting it after a consistency review of round 4: 'I am happy, please write up the design and then split up the build into tasks'"
  - "Today's right pane, captured from the running sidecar for FEAT-0164 on 2026-10-26, which the context cards copy exactly"
asset: ""
implements:
  - "[[PHASE-045-The-Cockpit-In-Layers]]"
supersedes: ""
superseded_by: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
related:
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[FEAT-0164-The-Overview-Leads-With-The-Phase-Being-Worked-On]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[ADR-0044]]"
  - "[[DES-0015-The-Cockpit-In-Layers]]"
  - "[[DES-0016-Levels-Of-Abstraction]]"
  - "[[REFERENCE-CAPABILITY-REGISTER]]"
tags: [design, workers, overview, right-pane, projects]
---

# Every page shows what each worker is doing and which notes it touches

## Problem

Edwin can't tell from the cockpit what is happening right now. In particular, he can't tell which notes the agents are reading and writing. On 2026-10-26 he said the screen carries too much text and not the right information.

Walking through today's screen area by area gave these findings:

- **The top bar has a red badge that is not a decision.** The overview's badge of 23 counts commits not pushed, and it is drawn in the same red as the badges for things waiting on Edwin. CI and the test run also sit in the top bar, although each belongs to one project.
- **The overview is mostly lifetime numbers.** It shows six counters, a static focus card, a phase map with no sign of who is on what, and commit lines too long to read at a glance.
- **The overview's right pane describes the whole corpus.** Its record column (decisions, verification, reviewed, unreleased) answers no question about the present.
- **The workers live in a band above the terminal.** The band shows a trail and one row per worker, and on most pages that is the only trace of the agents.
- **The left pane's activity panel is the part that works.** It is the panel misnamed "Needs you", which shows each project's agent, what changed since you last looked, its git state, and permission prompts. Edwin likes it. It is kept and given more to do.

## Approach

Four rules shape the design.

1. **The same frame on every page.** The left pane's projects panel, the right pane and the footer look the same whichever page is open. Only the centre and the top of the left pane change by page.
2. **Workers sit beside the context.** The right pane shows the context of a note at the top and one card per worker below it. This mirrors the left pane, where the projects panel sits at the bottom.
3. **Squares instead of sentences.** The overview's phase squares already have a colour code. The same code draws a phase's items, the tasks of a worker's feature and a context card's finished rows.
4. **Each fact sits with what it belongs to.** CI belongs on its project's card, a waiting decision under its phase, and a permission prompt in the projects panel, where it is seen from any project.

## The design

![Plate 1 — the overview](__attachments__/DES-0017-plate-1-overview.png)

Plate 1, the overview. The phases and what waits on you are on the left, with the projects panel below them. The centre shows what the workers are doing now, where they are in the project, and the commits since the last push. The right pane shows the context of main's note, with the four worker cards below it. The values are realistic but made up: the costs, the other projects' states and the permission prompt.

![Plate 2 — a feature page](__attachments__/DES-0017-plate-2-feature-page.png)

Plate 2, a feature page with FEAT-0164 open. The left pane's projects panel, the right pane's workers and the footer are identical to plate 1. The context now belongs to the open note, and its cards are today's cards.

![Plate 3 — one worker card at twice its size](__attachments__/DES-0017-plate-3-worker-card.png)

Plate 3, the worker card with each of its four lines explained. It looks the same on every page.

### The squares

*(Amended 2026-10-27. Edwin, 2026-10-27: "we agreed on the sizes and the square colours previously and now you seem to introduce yet another set of colours and styles for the same set of states? Can you make sure to reuse the already agreed solution currently … in the overview page?" This section first gave squares green, blue, hollow and red fills. That was a second colour code beside [[DES-0004-Attention-In-The-Squares|DES-0004]]'s, which the overview's phase rows draw today. The plates still show the first fills; where they differ, this text wins.)*

A square is one item, drawn exactly as the overview's phase rows draw it today (DES-0004; `makePhaseSquare` and `.ov-phase-sq` in the renderer). Nothing about the square is new.

- **Its colour is the item's type**, from the navigator's palette. Colour never shows state.
- **Its fill is the item's state.** Solid means done. An inverted fill that pulses means in progress, which is the status `doing`. Hollow means not started. DES-0004's other marks keep their meaning: solid with a slit for dropped, hollow with a strike for deferred, and an inverted fill that does not pulse for done but not proven.
- **A small dot on its corner means it waits on you.** This is DES-0004's attention mark.
- **Its size is the overview's:** 9 px for an item and 12 px for a feature.
- **A ring in a worker's colour marks the worker on that item now.** A worker has at most one ring.
- **Hovering over a square names its item.** Clicking it opens the note.

Every square is a note, and its fill is the note's status. That is its only meaning. *(Amended 2026-10-27: a square on a worker card used to be an entry of Claude Code's to-do list, a second meaning. Edwin chose not to use that list; see "The right pane, workers".)*

Each worker keeps one colour everywhere it appears: main blue, planner orange, Explore purple, the reviewer teal. A worker's colour appears in five places:

- its card's ring and context ring;
- the dots beside a phase in the left pane and on a project card;
- the ring on a phase square;
- the dot that leads the context's first line.

### Note IDs

Every note ID takes its type's colour from `src/project_os_cockpit/static/cockpit.css`, as in today's navigator. An ID is never link blue.

### The top bar

The top bar holds the page icons and the search box, and nothing else.

- **CI and the test run move to the project cards.**
- **A page badge counts only what waits on you on that page.** The overview's badge for commits not pushed is removed. The commits section and the project card already show that count.
- **An item waiting under a planned phase does not count.** This follows [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]] and [[ADR-0044]]. On 2026-10-26 the badges therefore read Intent 2, Issues 3 and Tests 2, a total of 7. Features had no badge, because both its waiting requirements belong to the planned PHASE-029.

### The left pane, top

The top of the left pane changes by page.

**On the overview it lists the active phases.** Each phase takes two lines:

- the ID, the title, and a dot for each worker on the phase;
- a progress bar and the percentage done.

A phase that is nearly done adds a hint such as "1 item left · close out".

**What waits on you sits under its phase.** Each waiting item has one row: a red verb, the note's ID and its title. The verbs are Approve, Triage, Decide, Accept and Run. "Run" is for an acceptance test you run by hand; the word "walk" is not used anywhere. Items with no phase sit under a "No phase" line after the active phases. The heading shows the total waiting, the same 7 as the badges.

**Planned and Completed are two folded lines.** Each has today's open/close arrow, an uppercase name and a count.

- The Planned line names its waiting items in grey, for example "3 waiting, not counted".
- Opened, the Planned line lists every planned phase, each with its waiting items.

**On another page it keeps today's navigator.** On the features page that is the features-by-phase tree. That page's waiting items sit under their phase in the same way. On the feature page this means REQ-0032 and REQ-0034 under PHASE-029, inside the open Planned line.

### The left pane, Projects

The projects panel sits at the bottom of the left pane on every page.

**Permission prompts come first.** Each prompt names the worker, the command, how long it has waited, and the project it comes from. It has Allow and Deny buttons, which are what FEAT-0159 built. A prompt shows whichever project is open, because the panel exists to be seen from anywhere.

**Then there is one card per project.**

- **Line 1:** the project's name, its workers' dots, the total cost of its workers, and a ✕ to dismiss the card. The ✕ is today's dismiss, which lasts until something changes.
- **Line 2:** a summary of the workers, such as "3 workers · planner waiting for your permission". For a project with no workers it gives the agent state, such as "Codex · turn finished, needs review · 6 min" or "idle since 11:40".
- **Line 3:** today's since-line, for example "since you looked, 2 h: 3 tasks done · 1 needs you".
- **Line 4, the health line:** CI, the live test run, files not committed, commits not pushed, and "restart to update" when the project's sidecar is older than the cockpit.

**When you are needed again** (amended 2026-12-29, FEAT-0189, TASK-0851). Main's line ends in the time left, "~25 min", while its session has an open estimate, with the full time and its range on hover. Past the expected time it reads "any moment", past the range "12 min over", and a session at work for 5 minutes or more with no estimate reads "for 12 min". It sits on that line, so the card keeps its size.

**The time bar on a project card** (amended 2026-12-29, FEAT-0189, TASK-0855). A bar of 44 by 4 px sits on main's line, just before the time left. The time gone is in main's colour, the range the job could finish in is a plain lighter tint, and time past the range is amber. It has no best-guess mark, because stripes and marks are unreadable at that size. The activity text is cut first, never the bar or the time, so the card keeps its height. A project with no time from an estimate has no bar. The choice and the four others Edwin was offered are on the [progress bar options page](DES-0017-progress-bar-options.html), option 1.

A failed CI run gives the card a red left edge. The open project's card has a blue outline. Clicking a card opens that project at the right place, as today. Under the cards, "4 finished today · sessions ›" stays as it is.

### The centre, on the overview

The overview's centre has three sections.

1. **Now, in detail.** There is one card for each worker that has an item. The card heads with the worker and the note it works on: a task for main, and the feature being planned for the planner. Under that comes the note's title, then the tasks of the worker's feature as a checklist: one row per task with its square, ID and title, the worker's own item ringed, as on its worker card. While a permission prompt is held for the worker, its item's row says so in red. *(Amended 2026-10-27: the checklist was the worker's Claude Code to-do list.)*
2. **Where the workers are.** The squares of each phase a worker is on, one row each, with the rings showing who is on which item. Clicking a phase in the left pane adds its row.
3. **Since the last push.** The count of commits not pushed and a Push button, then one row per feature: its ID, its number of commits, and the latest commit's subject. Commits whose message names no feature group as "no feature". The button is the push a person clicks. The cockpit still never pushes by itself, and a remote that deploys is still refused.

These leave the overview: the six lifetime counters, the static focus card and the long commit lines.

### The right pane, context

The top of the right pane shows one note's context, on every page.

**Which note it shows:**

- On a page with a note open, it shows that note.
- On the overview, where no note is open, it shows the note of the selected worker card. Main's card is selected by default, and clicking another worker's card switches the context to that worker's note.

**The first line names the note:** the worker's dot, the note's ID and title, and either "main's note" or "the open note".

**Below that come today's context cards, unchanged.**

- "Links from this note" and "Backlinks" each list one bordered card per note type.
- Each card's heading shows the plural type name, an open/close arrow, and a summary on the right such as "4 · 2 done".
- A card whose items are all finished stays closed.
- A row shows the ID in its type's colour and the title, then the AGENT chip if the session touched the note. It shows a status pill only when the card's statuses differ.
- No row has a square or any other mark in front of it.

**One addition:** in a card that mixes open and finished items, the finished rows fold into a single line at the bottom of the card, such as "▸ 3 done", followed by a small solid square for each, in its note's type colour. Clicking the line opens the rows, and hovering names them. Nothing is hidden; finished rows only take less space. That is the line between this fold and the hide-completed filter [[TASK-0269]] removed.

The context scrolls, and its bottom edge fades out above the worker cards. The overview's record column leaves the right pane.

### The right pane, workers

Below the context, one card per worker, the same card on every page (plate 3).

1. **Line 1:** a context ring showing how full the worker's context window is, then its name, its model and its cost so far.
2. **Line 2:** what it is doing right now and for how long, for example "Editing FEAT-0163 · 2 min". It reads "Waiting for your permission · Bash" in red when it is blocked. The card then gets a red outline.
3. **Line 3:** the tasks of the worker's feature as squares, in the feature's order, with the worker's own item ringed in its colour.
   - **The note a worker is on** follows the rule the Now item already follows: the ticket it last wrote or created that is not finished, else the one it last wrote or created. A worker that has only read notes, such as the reviewer or an Explore agent, is on the ticket it read most.
   - **A worker on a task** sees the tasks of that task's feature.
   - **A worker on a feature**, such as the planner, sees that feature's tasks. They appear one by one as it writes the task notes.
   - **A worker on an item with no feature**, such as an issue in a phase, sees the phase's features and its items with no feature, as the overview's phase row groups them.
   - **A worker on no note** shows no squares.
   - A square changes when its note's status changes. Steps inside one task do not show.
   *(Amended 2026-10-27. Line 3 first showed the worker's to-do list from Claude Code's task tools. Edwin, 2026-10-27: "We don't want the claude todo list but can we create a to-do list ourselves either inferring it from the tasks in the feature and features in the phase or create a separate one?", then "yes, go ahead with A and the three steps". In Claude Code 2.1.311 those tools are off on current models, and turning them on costs context and keeps a plan outside the notes; FEAT-0167, open question 3.)*
4. **Line 4:** the two or three notes it touched last, one row each. A row has an icon for read, edited or created, then the note's ID and title, and how long ago. Clicking a row opens the note.

**Main's card has one more line, under line 2, when there is something to say about when you are needed again** *(amended 2026-12-29, FEAT-0189, TASK-0851)*: "Needs you in ~25 min · 14:40 (14:25–15:10)", in local time, and a time on another day names the day. Past the expected time and still in the range it reads "Any moment, by 15:10"; past the range "12 min over, was 14:40", counted from the expected time. An expected time that moved 5 minutes or more since the first one adds "· moved 15 min later" or "sooner". A session at work for 5 minutes or more with no open estimate reads "Working for 12 min, no time given". Hovering shows what may need you sooner and when the time was last revised. While a helper works after the turn has ended, or the turn is over and the estimate is still open, line 2 reads "Working in the background" in place of "Waiting for you". It shows no time while a permission prompt is held, while the session needs your input, when the session is not live, or once the estimate is finished during the turn. An agent's card has no such line.

**Under that line, the time bar with a soft end** *(amended 2026-12-29, FEAT-0189, TASK-0855)*: a full-width bar, 6 px high.

| Part | Where it runs | How it looks |
|---|---|---|
| Time gone | from the start of the job to now | main's colour |
| Soft end | from the earliest to the latest time | striped, in the same colour |
| Best guess | at the expected time | a thin mark |
| Over the range | from the latest time to now | amber |

The full width runs from the start of the job to the latest time, and once that has passed, from the start to now. Inside the soft end the time gone covers the stripes, so what stays striped is still to come. When the agent moves its estimate later, the time gone takes a smaller share and the bar steps back. The bar shows only where a time from an estimate shows, and not at all when the file has no usable start time. It moves every 30 seconds without a transition. A screen reader is not given it, because the words beside it say the same; hovering shows the same text as the words. The design is option 1 on the [progress bar options page](DES-0017-progress-bar-options.html).

**One line above the projects** *(added 2026-12-29, TASK-0852)* says how long you are free and which project needs you next: "Free for ~12 min · project-os-dev is next". While something waits it says how many wait instead, and never "Free". It takes two lines at most in the 239 px panel, and a long project name is cut before the time is. Hovering lists every project with an open estimate; clicking opens the next one. It changes no card and not the order of the projects.

The workers are main first, then the agents in the order they started.

- **A finished agent fades.** Its card stays until your next prompt.
- **A worker that comes next has a dashed card.** Its line 2 says what it will do and what it waits for, for example "Reviews FEAT-0163 once you have run TST-0099". The next worker comes from the lifecycle: a feature waiting for review gets the independent reviewer.

These cards replace the band above the terminal that FEAT-0163 built. Its trail is replaced by the context's first line, and its worker rows by the cards. The terminal sits directly under the centre.

### The footer

The footer shows the sidecar's state and the page's route on the left. On the right are Claude's 5-hour and 7-day usage and Codex's 7-day usage, each as a full bar with its percentage. Edwin chose this footer on 2026-10-26 over the other footer options on the canvas. Today's Usage block in the left pane leaves.

## Where the data comes from

| Part | Source | New or existing |
| --- | --- | --- |
| The notes a worker reads, writes and creates | The sidecar's per-worker ticket record, filled at PreToolUse ([[TASK-0690]], shell reads [[TASK-0701]]) | Existing |
| Context ring, model and cost per worker | The meters on `/api/cockpit/state` ([[TASK-0700]]) | Existing |
| The note each worker is on, and its feature's tasks | The Now item's rule ([[TASK-0691]]) applied to each worker's tickets, and each task's status from the index. The same for Claude and Codex workers | Existing rule, extended to agents |
| The next worker | The lifecycle of the item in focus: a feature at review gets the independent reviewer | New |
| Permission prompts, Allow and Deny | [[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]] | Existing |
| CI and the test run per project | Each workspace's CI reading and live run ([[FEAT-0161-The-Tests-Page-Shows-The-Live-Test-Run-And-The-Latest-CI-Run]]), moved from the top bar | Existing, moved |
| What waits on you, by phase | `/api/cockpit/nav` and `/api/cockpit/obligations`, grouped by `phase:`, with planned phases not counted ([[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]) | Existing, regrouped |
| The since-line, the dismiss and the agent state per project | Today's activity panel | Existing |
| Commits grouped by feature | `git log` since the upstream, grouped by the IDs in each message | New grouping |
| The context cards | `/api/cockpit/context` | Existing |
| Usage | The statusline reading for Claude, `desktop/src/ipc/codex-usage.ts` for Codex | Existing |

## Out of scope

- **Narrow windows.** The plates are 1440 pixels wide. At 1100 the centre is about 430 pixels, and the two "Now, in detail" cards no longer fit side by side. The build stacks them, and the right pane can still collapse as it can today. A full layout for narrow widths is not designed here.
- **Dark mode.** The plates are light only. Every colour comes from an existing token or a type colour, so dark mode follows the tokens.
- **Deck.** Deck tracks the change through the capability register, and nothing is designed for it here.
- **DES-0015 and DES-0016.** This design takes no position on their layers or levels, and decides none of the open decisions D1 to D16 on PHASE-045.

## Revisions

- 2026-10-26 — Written from round 4 of the design canvas after Edwin accepted it. The rounds before it are on the canvas.
- 2026-10-27 — "The squares" reuses the overview's squares (DES-0004) in place of a second colour code, at Edwin's request.
- 2026-10-27 — Line 3 and the "Now, in detail" checklist show the tasks of the worker's feature, read from the notes, in place of Claude Code's to-do list (Edwin chose option A). A square now has one meaning: a note's status.
- 2026-12-29 — Main's worker card and the project card say when you are needed again (FEAT-0189, Edwin's request of that day).
- 2026-12-29 — Both cards also draw the estimate as a time bar with a soft end (TASK-0855; Edwin chose option 1 on the [progress bar options page](DES-0017-progress-bar-options.html)).

## Review

Edwin reviewed every round on the canvas, and his comments are its threads. The design was accepted on 2026-10-26. No independent review has been run on the note itself.

---
type: "[[design]]"
id: DES-0018
aliases: ["DES-0018"]
title: "One way to answer what waits on you: a bar above the terminal that agents and you both use, with the passage it is about highlighted in the note above it"
role: proposal
status: accepted
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-11-20
source:
  - "Edwin 2026-10-29, after three bare questions from a your-sudoku session: 'The issue is that I have no way to see the context for these items, so I don't know what to do. It would be great if when the LLM is asking me questions which require context that it shows me the context in the cockpit main editor section?'"
  - "Edwin 2026-10-29: 'I think what I would like is to have a question bar (maybe more) above the terminal, which can be controlled by the LLM and then the context to appear and highlighted in the editor above. I think the question bar can be a little more complete and maybe should allow the LLM to provide a more interactive option then just asking questions'"
  - "Edwin 2026-10-29: 'I would like to consider resolving other items as well this way, we have multiple ways we interact with the tickets and they are all slightly different, the ticket acceptance, state changes, issue triage, acceptance testing ... it would be good to introduce a unified solution.'"
  - "Edwin 2026-10-29: 'I think I need to see the UX more completely before I can fully comment and did you take into the account the design process and that this should also run fully through the cockpit and should not require opening of third-party web-browsers'"
  - "A survey of the code on 2026-10-29: 25 ways a person decides or answers through the cockpit, listed with file and line in the session's notes and summarised under 'Every way you answer today' below"
  - "Online research on 2026-10-29: LangChain Agent Inbox, MCP elicitation, Claude Code's AskUserQuestion and tool approvals, the OpenAI Agents SDK, Linear Triage, GitHub suggested changes, Gerrit labels, TestRail and Xray, Horvitz (CHI 1999), Amershi et al. (CHI 2019), Iqbal and Bailey (CHI 2008)"
  - "Edwin 2026-10-29, after round 1: 'I don't need 9 different use-cases, the solution should be able to handle all use-cases I would be happy if there were more than 9! We need 9 different types of solutions! Note: it seems to be more and more like we can do all the workflows in the same view ... maybe views can be retired or suggest how else we should be using them, happy to consider different views for different contexts or tools? Research fully and suggest!'"
  - "Second online research on 2026-10-29, on kinds of solution and on merging views: Obsidian Meta Bind and Tasks, Google Docs suggestions, Notion suggested edits, MCP Apps, the OpenAI Apps SDK, Gerrit's attention set, Graphite, the Codex app, GitHub Copilot mission control, Warp's agent panel, Claude Code sandboxing and auto mode, Electron's Notification actions, Linear custom views, VS Code panels and Zen mode, Raskin on modes, Mark et al. (CHI 2008), Meyer et al. (TSE 2018), van der Sijs (2006), Parasuraman and Manzey (2010)"
  - "A survey of the cockpit's views on 2026-10-29: about twenty views and their overlaps, summarised in round 2's third tab"
  - "Edwin 2026-10-29, accepting round 3: 'I accept, please restart.'"
asset: "DES-0018-round-3-one-bar.html"
implements: []
supersedes: ""
superseded_by: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
related:
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
  - "[[FEAT-0158-A-Dispatched-Prompt-Is-Submitted-Not-Typed]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[FEAT-0060-Transitions-And-Ticks-On-The-Note]]"
  - "[[FEAT-0076-Escalation-With-Defaults]]"
  - "[[FEAT-0097-A-Decision-Offers-Its-Options]]"
  - "[[FEAT-0111-The-Marks-The-Record-Already-Uses]]"
  - "[[FEAT-0069-Annotate-To-Request]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
  - "[[REQ-0027-Every-Write-Guarded]]"
  - "[[REQ-0028-Evidence-Names-Its-Witness]]"
  - "[[ADR-0037-A-Verdict-Is-An-Event]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[ISS-0285-The-Mark-Dialog-Offers-Verdicts-The-Write-Path-Refuses]]"
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
  - "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
tags: [design, bar, questions, triage, acceptance, review, agents]
---

# One way to answer what waits on you

## Problem

On 2026-10-29 a your-sudoku session ended its turn with three questions, and Edwin could not answer them. The context existed: the agent had written it into REQ-0109's "Amendments proposed" and TASK-0281's "What is left". Nothing in the terminal pointed there, and two of the three questions named no note at all.

That is one case of a wider problem. The cockpit has **25 different ways** for a person to decide or answer something, and they grew one feature at a time:

- **They use six different sets of words for the same outcomes.** An approval is `granted` in one store and `allow` in the plugin. A failed check is `fail` in the ledger and `failed` in the old fields. An approval on the review desk is `accepted`, `plan-accepted` or `approved` depending on what was approved.
- **Only two of them tell the agent your answer.** Permission prompts do. The review desk's "Answer" and "Request changes" send a prompt, but to whichever session is live now, not the one that asked.
- **The same act leaves different records.** Approving a requirement from the status row under its header writes a Decision record line. Approving it on the review desk writes review fields and no Decision record line.
- **Design rounds happen outside the cockpit.** DES-0017's four rounds and the phase bar's six options were drawn and commented on in a web browser. The cockpit's review desk can accept or decline a design, but it cannot show boards side by side or take a comment on one.

## Approach

Five rules shape the design.

1. **One bar for everything that needs your judgement.** It sits between the note and the terminal, in the space DES-0017 emptied. An agent's question, a permission prompt, a triage decision, a test step and a design round all arrive there, one card at a time.
2. **Every card names a note and a passage.** The note above the bar scrolls to that passage and highlights it. A card without a note is refused, which on its own would have fixed the incident.
3. **The same few answers everywhere.** Accept, Change, Reply, Decline and Later, plus the options a card offers. A test result (pass, partial, fail, blocked, N/A) is the value you pick in a step, not a sixth verb.
4. **The answer goes into the note and back to whoever asked.** A line under the note's "Decision record", and a prompt to the session that asked, or to the next session when that one has ended.
5. **Everything happens inside the cockpit.** No step opens a web browser, including design review.

## Round 3: one bar, with the note as its context

Edwin shortlisted 1, 3, 4, 5 and 7 from round 2 and asked how best to combine them. Round 3 is [round 3's page](DES-0018-round-3-one-bar.html), the asset this note opens. It draws them as one design:

- **The bar above the terminal is the one place you answer** (kind 1). It carries the cockpit's own cards: a question with options, a permission prompt, accepting or sending back a whole item, a proposed edit, and a list of checks.
- **An agent's widget opens inside the bar** (kind 7) for anything those cards do not cover. The widget is framed and sandboxed. A click in it only proposes an answer; the cockpit's Send button, outside the frame, sends it. [[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]] must be fixed first: today a framed page can make the sidecar change notes.
- **The note above is the context, never the place the question is asked.** The passage is highlighted. A proposed edit is drawn in the note as a tracked change (kind 3), and its verdict is in the bar. Answers are written into the note as dated "Decision record" lines, which is the one part of kind 2 kept.
- **A permission prompt is in both places.** The open project's prompt is in the bar, with the command in full, what the agent said just before, and the step it is doing. Every project's prompt is also in its card on the left, with Approve · Deny, so a project you are not looking at can be answered. Both show one approval record, so answering in either clears both.
- **The overview is the queue** (kind 4, Edwin's question). The overview's left pane already lists what waits on you by phase (FEAT-0165), so there is no separate "Waiting on you" page. Selecting a row puts that item in the bar with its note above.
- **A sitting is the bar stepping through that queue with the side panes hidden** (kind 5). Triage happens there, one issue at a time; Esc ends it, and a blocking prompt still reaches you.

The page has ten scenarios: nothing waits, main's three questions, permission prompts, a proposed edit, accepting a feature, a list of checks, a widget from the agent, a design round, the overview as the queue, and a sitting.

Since round 2, a prompt in the cockpit waits until it is answered: [[TASK-0752-A-Permission-Prompt-Waits-For-The-Cockpit-Until-It-Is-Answered]] removed the 5 s limit at Edwin's request.

## Round 2: kinds of solution

Round 1 drew one kind of solution, the bar, across nine use cases. Edwin asked for at least nine different kinds, each able to handle every use case. Round 2 is [round 2's page](DES-0018-round-2-solution-types.html), the asset this note opens. It has three tabs.

**Kinds of solution.** Eleven kinds, each drawn handling the same three questions, with the products that prove it, what it is good at, what it costs, and which use cases it hands to something else:

1. **The bar above the terminal** — round 1.
2. **Answer in the note** — the agent writes each question into the note as a marked block with its options; you answer by ticking or editing in the note.
3. **Cards in the note's margin** — questions and tracked suggestions beside the passage, like comments in Google Docs.
4. **A "Waiting on you" page** — one list of everything, worked from the keyboard, with the selected item's note beside it.
5. **Sittings** — non-blocking requests wait for a pass you start on purpose; only blocking ones reach you in between.
6. **A conversation on each note** — a thread per note in the right pane, with buttons in the agent's messages.
7. **Widgets the agent ships** — the agent sends a small framed page for each request (MCP Apps).
8. **Review the change set** — you judge what a session or feature produced as one set; questions are comments on its lines.
9. **A decision board** — cards in columns: waiting on you, on an agent, later, settled.
10. **The agent's card is the place** — the worker cards in the right pane carry the question and its buttons.
11. **A guided walk** — the centre pane asks one thing per screen, in large type, with the passage above it.

Three **layers** cannot hold every use case alone, so they sit on top of whichever kind is chosen: **rules first** (only exceptions reach you; Claude Code's sandboxing cut its own permission prompts by 84%), **notifications with buttons** (Electron supports them today), and **one key for "next decision"** (a palette and single keys on every view).

**Compare.** A table of every kind against the nine use cases, and against four things the research says matter: whether the context stays in view, whether it batches, whether it interrupts, and where the answer is recorded.

**What happens to today's views.** About half of the cockpit's twenty views exist mainly to list or take decisions. One owed item is listed in up to six places; marking a check happens in four, and running a test in three, each writing a different record. The proposal is four ways of working in one window — **Work**, **Sitting**, **Release** and **Fleet** — and three lenses on a note — **read**, **review** (before and after) and **run** (step by step). It retires the review desk (ADR-0020 retired it in August; the route still answers), the acceptance runner (no note in any repository under `~/Dev/repos` has the "Acceptance runs" section it writes), and three pieces of dead code. It merges the Features, Issues and Tests landings' owed rows into saved filters of one "Waiting on you" collection, and the Agents page with the Draft window into "Fleet".

### What I would combine

The research's strongest pattern is one store of waiting items with a few ways in, the same verbs everywhere, and rules to cut the volume. For this cockpit that reads as:

- **Answer in the note (2) as the record.** It is what project-os already is: the note is the source of state, and the question and its answer stay in git and in Obsidian.
- **Sittings (5) as the rhythm**, with the **bar (1)** only for what blocks an agent while you work.
- **Review the change set (8) for accepting a finished feature.**
- **Rules first (layer A)** to cut what reaches you at all.

This is a recommendation, not a decision; the shortlist on the page is for Edwin's own.

## Round 1: the bar

The interactive page is [round 1's page](DES-0018-one-way-to-answer.html), beside this note. Open it in the cockpit: it is framed in the centre pane like any design page. It draws today's layout from DES-0017 with the bar added, and has nine scenarios. Click into it to use the keys.

![Plate 1 — the agent's three questions arrive as one group in the bar; the first one's passage in REQ-0109 is highlighted and numbered 1, the second's is numbered 2](__attachments__/DES-0018-plate-1-the-agent-asks.png)

Plate 1: the three questions from 2026-10-29, as they would have arrived. The bar says which session asked and which section the question is about. The options are the agent's, with its proposal marked. "Send 3 answers" lights up once all three are answered.

![Plate 2 — a triage round Edwin started; the second issue is on screen and the first one's answer is confirmed with an Undo link](__attachments__/DES-0018-plate-2-triage-round.png)

Plate 2: a triage round you start yourself from the quiet bar. Each answer is written at once, with Undo, and the bar moves on.

![Plate 3 — an acceptance walk at step 3 of 5; steps 1 and 2 are marked Pass in the test note, step 3 is marked Fail and asks for one line](__attachments__/DES-0018-plate-3-acceptance-walk.png)

Plate 3: an acceptance walk. The step is highlighted in the test note, number keys record a result, and a failure asks for one line that becomes an issue.

![Plate 4 — a design round with four boards in the note; board B carries a pinned comment and is picked in the bar](__attachments__/DES-0018-plate-4-design-round.png)

Plate 4: a design round inside the cockpit. The boards are in the note; a click on a board pins a comment to it; the bar picks a board or asks for another round.

### The nine scenarios on the page

1. **Nothing waiting.** The bar is one quiet line offering the rounds you can start: Triage, Decide, Walk, with the same counts as the left pane's rows, and "Ask the agent…".
2. **The agent asks.** Your three questions, as plate 1. Question 2 is a proposed edit: the note shows criterion 6 as before and after, and you can drop either change.
3. **A permission prompt jumps the queue.** It goes to the front of the bar with a red edge, and the waiting questions stay behind it. A prompt from another project stays in the Projects panel on the left, as TASK-0739 placed it, because you must see it from any project.
4. **A triage round you start.** As plate 2. The options are exactly what the server allows for an issue at triage, with severity asked for when you accept.
5. **A decision with options.** An ADR's options are read from its Options section; hovering or picking one highlights it in the note.
6. **An acceptance walk.** As plate 3. The last card shows what the run will write before anything is written.
7. **A design round.** As plate 4.
8. **The note changed, and the session ended.** "Changed since asked" shows the edit before you answer. With the asking session gone, the answer is kept in the note and the next session is told.
9. **An open question, and Later.** A text box with the agent's suggestions as one-click answers. Later puts the card away until the next pause, for an hour, or until the note changes; it is not a "no".

## Every way you answer today, and where it goes

The survey found 25 interactions. Grouped:

| Today | Where it is today | In the bar |
|---|---|---|
| Status change on a requirement, ADR, design or issue (the status row under a note's header) | centre pane, below the metadata | a choice card built from the server's list of legal moves; scenarios 4 and 5 |
| An ADR's option | a drop-down in the same row | the options of the same card; scenario 5 |
| Ticking or reconciling a criterion | inline under the checkbox | a choice card when an agent asks; still inline when you click the box |
| Review desk: accept, reject or amend a set; decide one ADR or requirement; accept or decline a design | the `~review` page | choice and edit cards; design boards in scenario 7 |
| Review desk: answer an agent's question | the `~review` page | question card; scenarios 2 and 9 |
| Permission prompt | the project's card in the Projects panel | confirm card at the front of the bar for the open project; other projects unchanged; scenario 3 |
| Manual test run, feature acceptance run, release test sheet, marking one check, settling a release check | four different pages and one dialog | one steps card; scenario 6 |
| Filing an issue from a failed step | capture box | the failure's one line, drafted as an issue at triage |
| Inbox: store or discard | left tray | choice card |
| "Caught up" on the History page | History page | a notice card you mark as seen |
| Dispatching a prompt to a session | header verbs and the menu | "Ask the agent…" in the quiet bar |
| Release lifecycle (prepare, seal, mark released, abandon, delete) | release page | stays on the release page; sealing and deleting become confirm cards when an agent asks |
| Agent focus | any page | unchanged, and gains a quote to highlight |

## Everything stays in the cockpit

- **Design rounds move in.** Today they are drawn and commented on in a web browser. Here the boards are pictures or an HTML page beside the DES note, framed in the centre pane as ADR-0042 allows, and comments are pinned to a named board. The design-authoring playbook already says a design is pictures in a note, so nothing new is needed to store a round: each round is a commit and a line under Revisions.
- **No card sends you elsewhere.** MCP's "URL mode", which sends a person to a web page to answer, is not used. Codex, which cannot receive a prompt from the cockpit, gets the answer copied to the clipboard and pasted into its own terminal pane, which is still the cockpit.
- **The phone or tablet reader stays read-only.** It shows the cards and cannot answer them until the network endpoint has a login (PHASE-029's REQ-0034).

## What the agent does

- **`cockpit ask`, beside `cockpit focus`.** The agent names the note, quotes the passage, and gives the options, a proposed edit, suggestions, or the steps. It files the card and ends its turn. With `--wait`, it stays in its turn until you answer.
- **Claude Code's own question dialog is turned into a card.** The plugin cannot answer that dialog, but a hook may refuse the call. In a cockpit terminal the plugin refuses it, files its questions and options as a card, and tells the agent the answer will come as its next prompt. This needs a live test first: the agent sees a refused call and may try again.
- **One reminder per session.** When a turn ends with a question to you and no card was filed, the plugin tells the agent once.
- **The rule goes upstream.** When to ask (a judgement that is yours under REQ-0026) and how belongs in `tools/instructions/COCKPIT.md`, which is template-owned, so it is proposed to project-os.

## Who answered

Your answers are signed by the shell, never by the request. The shell already sends a secret that only it holds, for permission prompts and deliveries. Any answer carrying it is yours, under your OS username. Any other request is recorded as the agent's, and a status change that only you may make is refused. Today the routes that change a note check only that the request came from this machine, and an agent's terminal is on this machine; seven places write `user:edwin` into the record whoever acted.

## Open decisions

These are Edwin's. Round 2 adds two that come first:

- **D0. Which kinds of solution, and in what combination.** The page's shortlist is for this; D1 to D6 below were written for the bar and are re-read once D0 is answered. **Edwin's shortlist, 2026-10-29:** 1 (the bar: best for an agent's question or permission, and for a list of checks, with room for more context; possibly design), 3 (margin cards, for wording, but not for accepting a whole item, where the bar fits), 4 (asked how it relates to the overview), 5 (could not be marked: the board drew its centre in a zero-wide column; fixed), and 7 (agent widgets, "in general the best", perhaps shown in the bar with the note above as context). On 2 (answer in the note): the blocks look messy and incoherent today, and often the question should not be in the note at all; the note gives the context.
- **D8. Widgets in the bar.** Agree that an agent may send a framed page into the bar, that it can only propose and never send, and that ISS-0301 is fixed before any of it is built. **Edwin agreed, 2026-10-29.**
- **D9. Projects with no sidecar.** A project's sidecar starts only when the project is opened in the window. After a restart, a project not yet opened has none, so its permission prompts go straight to its terminal and its card cannot show them. Recommendation: start a sidecar for every project with a live Claude session, so its card can always answer. **Edwin agreed, 2026-10-29.**
- **D7. The views.** Whether to work in four ways of working and three lenses on a note, and which of the retirements and merges on round 2's third tab to make. **Edwin, 2026-10-29: build this without changing the views for now.** The bar, the prompt in the project card, the overview as the queue and the sitting all fit the cockpit's current pages, so the views proposal waits.
- **D10. After you answer, you go back to where you were.** Edwin asked whether answering brings you back to the screen you came from, and thought it should. Round 3 now does this; try scenario 9. The rule:
  - **You opened the item from a list** (an overview row, a project card, a badge): once it is answered you are back on that list. The answered row is gone, the next row is selected, and the bar says what was sent, such as "Done: FEAT-0021 is done."
  - **An item with several parts** (three questions, a list of checks, a design round, a sitting) brings you back only after the last part is sent.
  - **Esc goes back without answering.** The item stays in the list.
  - **The item came to you where you already were**, such as an agent asking about the note you have open: you stay, because there is nowhere to go back to.
  - **A permission prompt answered from its project card** never moves you.
  - While an item is open from a list, the bar's first line says where you came from and that Esc goes back.

- **D1. The five answers.** Accept, Change, Reply, Decline, Later — or other words. Every surface is renamed to match. **Edwin, 2026-10-29: these five.** **Amended 2026-11-20 for question cards only:** a card made of an agent's questions has Accept, Decline and Later, and a note box under each question takes the place of Change and Reply. Every other card kind keeps all five (FEAT-0184).
- **D2. An unanswered question.** Either it lapses after a time into the assumption the agent stated (FEAT-0076 defines 24 hours and nothing applies it), or it stays open until answered. Nothing destructive ever lapses. **Edwin, 2026-10-29: "go with the suggestion".** The note never named one, so this records the option its wording leans toward: an unanswered question lapses after 24 hours into the assumption the agent stated, which is written where the answer would have gone (FEAT-0076's rule). A permission prompt, anything destructive and any judgment reserved for Edwin never lapses; they wait. To be confirmed by Edwin, since it is a reading.
- **D3. The status row and the review desk.** Keep them as other views of the same cards, or retire them once the bar covers what they do. **Edwin, 2026-10-29: keep them for now.**
- **D4. Claude Code's question dialog.** Turn it into a card (it needs a live test), or rely on the rule and the reminder. **Edwin, 2026-10-29: turn it into a card.** It needs a live test with Claude Code first.
- **D5. Who applies a proposed edit.** The agent, after you accept (simpler, and what the page shows), or the cockpit itself, later. **Edwin, 2026-10-29: the agent.**
- **D6. Where the bar sits.** Scenario 7 asks this as a real round: A one line, B a card that grows, C a drawer, D inside the terminal. The page draws B. **Edwin, 2026-10-29: B, a card that grows.**

## Out of scope

- **The release lifecycle's own page** stays as it is. It is a sequence of steps over many checks, not a question.
- **The phone reader answering cards** waits for the login PHASE-029 plans.
- **Defects found by the survey** are not fixed by this design. Three have a known cause and can be fixed on their own: the design desk's "Request changes" is always refused, because it sends fields the review endpoint does not accept; issues created in the cockpit carry no `reported_by:`; and an answer from the review desk goes to the session that is live now rather than the one that asked.

## Revisions

- 2026-11-20 — D1 amended for question cards. Edwin accepted a redesign of the question card (https://claude.ai/artifact/XJaH2tERgYd2VJGahAkPgd; his answer is in FEAT-0173's Decision record): a note box under every question replaces Change and Reply on a card made of questions. Every other card kind keeps the five answers. Built by [[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box|FEAT-0184]].
- 2026-10-29 — Accepted. Edwin accepted round 3 ("I accept, please restart."). It is built in [[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar|PHASE-047]] by FEAT-0170 to FEAT-0178, with the two prerequisites first: a framed page cannot change a note ([[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints|ISS-0301]]), and a sidecar for every project with a live Claude session (D9). D2 stays recorded as a reading: Edwin accepted the round without objecting to it, and FEAT-0178 asks him to confirm it before it is built.
- 2026-10-29 — Edwin answered D1 to D6: the five answers as named; D2 "go with the suggestion", recorded as the 24-hour lapse into the stated assumption, never for anything destructive, a prompt or a reserved judgment (a reading, to confirm); keep the status row and the review desk for now; turn Claude Code's question dialog into a card; the agent applies an accepted edit; the bar is B, a card that grows.
- 2026-10-29 — Edwin agreed D8 (widgets only propose, ISS-0301 first) and D9 (a sidecar for every project with a live session), and answered D7: build without changing the views for now. His question about returning after an answer became D10, and round 3's scenario 9 now does it: an item opened from the overview returns there once answered, with its row gone and the next selected; Esc returns without answering. Checked by key in a hidden Electron window; the ten scenarios still pass with no console errors.
- 2026-10-29 — Round 1. Written from the survey of 25 interactions, the online research, and twelve candidate ideas narrowed to nine, after Edwin asked to see the experience before commenting. The interactive page is the design; the four plates are screenshots of it for Obsidian and GitHub.
- 2026-10-29 — Round 2. Edwin asked for different kinds of solution rather than use cases of one, and for a proposal on the views. Eleven kinds and three layers, each checked against the nine use cases, from a second round of research; a survey of the cockpit's twenty views; the proposal of four ways of working and three lenses on a note. The note's asset is now round 2's page; round 1's page stays beside it.
- 2026-10-29 — Round 3. Edwin's shortlist (1, 3, 4, 5, 7) drawn as one design: one bar with the note as its context, widgets framed in the bar, prompts in both the bar and the project card, the overview as the queue, and a sitting as stepping through it. Ten scenarios, checked by click and key in a hidden Electron window at 1440, 860 and 700 px. The note's asset is now round 3's page.
- 2026-10-29 — Round 2 fix. Board 5 (Sittings) drew its centre in a zero-wide column, so it was unreadable; the centre is now pinned to its own column, and every board's Shortlist button was checked by a click. Edwin's shortlist is recorded under D0.
- 2026-10-29 — Edwin confirmed the reading of D2 ("1. yes"): an unanswered question lapses after 24 hours into the agent's stated assumption, never for a prompt, anything destructive or a reserved judgment. He also answered the questions the build raised: a feature at review is accepted by recording his verdict and having the agent close it out ("record verdict and have agent close"); a permission prompt keeps Approve and Deny ("keep"); Defer stays an issue's own option at triage ("keep defer"); a card that arrives while he reads another note waits ("wait"); and the bar's 35 px, taken from the note, is fine ("that is fine").

## Review

Not reviewed by a second reader. Edwin accepted round 3 on 2026-10-29, which answers D0 and D6. Every decision, D0 to D10, is answered; D2 was recorded as a reading, and Edwin confirmed it on 2026-10-29. The build is [[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar|PHASE-047]].

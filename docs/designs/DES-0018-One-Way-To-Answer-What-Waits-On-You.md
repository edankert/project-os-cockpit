---
type: "[[design]]"
id: DES-0018
aliases: ["DES-0018"]
title: "One way to answer what waits on you: a bar above the terminal that agents and you both use, with the passage it is about highlighted in the note above it"
role: proposal
status: proposed
phase: ""
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "Edwin 2026-10-29, after three bare questions from a your-sudoku session: 'The issue is that I have no way to see the context for these items, so I don't know what to do. It would be great if when the LLM is asking me questions which require context that it shows me the context in the cockpit main editor section?'"
  - "Edwin 2026-10-29: 'I think what I would like is to have a question bar (maybe more) above the terminal, which can be controlled by the LLM and then the context to appear and highlighted in the editor above. I think the question bar can be a little more complete and maybe should allow the LLM to provide a more interactive option then just asking questions'"
  - "Edwin 2026-10-29: 'I would like to consider resolving other items as well this way, we have multiple ways we interact with the tickets and they are all slightly different, the ticket acceptance, state changes, issue triage, acceptance testing ... it would be good to introduce a unified solution.'"
  - "Edwin 2026-10-29: 'I think I need to see the UX more completely before I can fully comment and did you take into the account the design process and that this should also run fully through the cockpit and should not require opening of third-party web-browsers'"
  - "A survey of the code on 2026-10-29: 25 ways a person decides or answers through the cockpit, listed with file and line in the session's notes and summarised under 'Every way you answer today' below"
  - "Online research on 2026-10-29: LangChain Agent Inbox, MCP elicitation, Claude Code's AskUserQuestion and tool approvals, the OpenAI Agents SDK, Linear Triage, GitHub suggested changes, Gerrit labels, TestRail and Xray, Horvitz (CHI 1999), Amershi et al. (CHI 2019), Iqbal and Bailey (CHI 2008)"
asset: "DES-0018-one-way-to-answer.html"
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

## The design

The interactive page is `DES-0018-one-way-to-answer.html`, beside this note. Open it in the cockpit: it is framed in the centre pane like any design page. It draws today's layout from DES-0017 with the bar added, and has nine scenarios. Click into it to use the keys.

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

These are Edwin's.

- **D1. The five answers.** Accept, Change, Reply, Decline, Later — or other words. Every surface is renamed to match.
- **D2. An unanswered question.** Either it lapses after a time into the assumption the agent stated (FEAT-0076 defines 24 hours and nothing applies it), or it stays open until answered. Nothing destructive ever lapses.
- **D3. The status row and the review desk.** Keep them as other views of the same cards, or retire them once the bar covers what they do.
- **D4. Claude Code's question dialog.** Turn it into a card (it needs a live test), or rely on the rule and the reminder.
- **D5. Who applies a proposed edit.** The agent, after you accept (simpler, and what the page shows), or the cockpit itself, later.
- **D6. Where the bar sits.** Scenario 7 asks this as a real round: A one line, B a card that grows, C a drawer, D inside the terminal. The page draws B.

## Out of scope

- **The release lifecycle's own page** stays as it is. It is a sequence of steps over many checks, not a question.
- **The phone reader answering cards** waits for the login PHASE-029 plans.
- **Defects found by the survey** are not fixed by this design. Three have a known cause and can be fixed on their own: the design desk's "Request changes" is always refused, because it sends fields the review endpoint does not accept; issues created in the cockpit carry no `reported_by:`; and an answer from the review desk goes to the session that is live now rather than the one that asked.

## Revisions

- 2026-10-29 — Round 1. Written from the survey of 25 interactions, the online research, and twelve candidate ideas narrowed to nine, after Edwin asked to see the experience before commenting. The interactive page is the design; the four plates are screenshots of it for Obsidian and GitHub.

## Review

Not reviewed. It waits for Edwin's walk through the nine scenarios and his answers to D1 to D6.

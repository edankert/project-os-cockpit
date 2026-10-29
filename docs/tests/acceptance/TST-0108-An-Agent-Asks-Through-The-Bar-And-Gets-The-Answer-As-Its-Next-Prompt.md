---
type: "[[test]]"
id: TST-0108
aliases: ["TST-0108"]
title: "An agent asks through the bar with cockpit ask or its question dialog, and gets Edwin's answer as its next prompt, or the next session does"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "A Claude session in a cockpit terminal, and the bar above it"
command: ""
last_verified: ""
covers: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"]
issues: []
tasks: ["[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]", "[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]", "[[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder]]", "[[TASK-0768-The-Rule-For-Asking-Is-Proposed-Upstream-And-The-Acceptance-Check-Is-Written]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[TST-0107-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
area: ""
after: []
tags: [test, acceptance, cards, bar, cockpit-ask, plugin]
---

# An agent asks through the bar, and gets the answer as its next prompt

## Purpose

Walks FEAT-0173's six acceptance lines in the cockpit app: an agent asks with `cockpit ask` or with Claude Code's question dialog, the question appears as a card in the bar, and Edwin's answer goes into the note and back to the session that asked, or to the next one.

## Setup

- The cockpit app on a build with FEAT-0172 and FEAT-0173, restarted after the build so the plugin and the sidecar are new.
- A project with a note the steps can name, such as a feature in backlog. This check uses `FEAT-0001` as the example; use any ID the project has.
- A Claude session in that project's cockpit terminal, in default or auto mode.
- `cockpit ask --help` in that terminal lists `ask`. If it does not, the `cockpit` on its PATH is an older copy: steps 1 and 2 cannot be walked there.

## Steps

1. In the session, ask Claude to run: `cockpit ask --note FEAT-0001 --quote "<a sentence from the note>" --option CSV --option "*JSON" --option Markdown "Which file format should the export use?"`
2. Ask Claude to run the same command without `--note`.
3. In the bar, answer step 1's card: pick JSON and Accept.
4. Watch the session after its turn ends.
5. Open FEAT-0001.
6. Ask Claude: "Before you plan FEAT-0001, ask me which file format to use, with your question dialog."
7. Answer that card in the bar with Reply and some words.
8. Ask Claude to file another card with `cockpit ask --note FEAT-0001 "Include completed items?"`, then type `/exit` in its terminal before answering. Answer the card in the bar, then start a new Claude session in the same terminal and type nothing.
9. In a new session, ask Claude a question that it cannot answer without you, such as "Plan FEAT-0001; I have not said which format I want." Do not mention the cockpit.
10. Repeat step 9 in the same session.

## Expect

- Step 1: the command prints the card's ID and says the answer comes as the next prompt. The bar shows the card with FEAT-0001 open above it, the quoted sentence highlighted, and three options, the second reading "JSON (proposed)".
- Step 2: the command fails and says the card must name the note it is about, with `--note`. No card appears.
- Step 3: FEAT-0001 gains one dated line under "Decision record", naming the question, "Accept — option 2: JSON (proposed)", who asked (`agent:claude`) and you as the one who answered.
- Step 4: the session's next prompt begins "Edwin answered your card in the cockpit about FEAT-0001" and carries the answer. You typed nothing.
- Step 5: the line from step 3 is there once.
- Step 6: no dialog opens in the terminal. The terminal shows the call refused with "Your questions were filed as card …", and Claude says in one line that the question waits in the cockpit. The bar shows a card with the dialog's question and options. Its text says the note was inferred: the note last opened with `cockpit focus`, or the snapshot's focus item.
- Step 7: the answer arrives as the session's next prompt, as in step 4.
- Step 8: the new session's first prompt begins "Edwin answered a card an earlier session in this project filed" and carries the answer. The ended session is not given it.
- Step 9: if Claude ends its turn asking you something in the terminal, it is sent back once with "You ended your turn with a question for Edwin in the terminal". It then files the question as a card, with `cockpit ask` or its dialog, and ends its turn.
- Step 10: no second reminder in the same session.

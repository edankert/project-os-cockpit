---
type: "[[test]]"
id: TST-0115
aliases: ["TST-0115"]
title: "A several-question card is answered in the bar with a note under each question, and the agent receives every note"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]", "https://claude.ai/artifact/XJaH2tERgYd2VJGahAkPgd"]
scope: feature
level: acceptance
entrypoint: "A Claude session in a cockpit terminal, and the bar above it"
command: ""
last_verified: ""
covers: ["[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"]
issues: []
tasks: ["[[TASK-0817-Every-Question-On-A-Card-Has-A-Note-Box-And-Picking-An-Option-Stays-On-It]]", "[[TASK-0820-A-Question-Card-Shows-A-Question-List-The-Current-Question-And-What-The-Agent-Receives]]", "[[TASK-0821-The-Quiet-Bar-Says-What-The-Session-Is-On-And-What-Waits-Elsewhere]]", "[[TASK-0822-The-Register-Rows-And-The-Tests-For-The-Redesigned-Bar]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
area: ""
after: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
tags: [test, acceptance, cards, bar, plugin]
---

# A several-question card is answered with a note under each question

## Purpose

Walks FEAT-0184 in the cockpit app: an agent asks three questions with Claude Code's question dialog, and Edwin answers them in the bar with a note under each one. The agent's next prompt carries every chosen option and every note. The walk also looks at the question list, the options in full, the preview, and the quiet bar after the card is sent.

## Setup

- The cockpit app restarted after FEAT-0184 is built, so the bar and the sidecar are current.
- A Claude session started in a cockpit terminal after the plugin was rebuilt, so its dialogs carry headers and descriptions. A session started earlier gives cards with no headers; that is step 9.
- A project whose focus note has at least one embedded picture, so the thumbnails have something to show. This repository works if the focus note has none: step 4 then checks that no thumbnail area is drawn.
- The cheapest way to get the card: ask the session "Use your question dialog to ask me three questions at once, each with a short header. Make one option of the first question say 'say in the note field', mark one option of the second '(Recommended)', and give the third an option whose description is over 300 characters."

## Steps

1. Ask the session for the three questions as in Setup. Wait for the card to appear in the bar.
2. Look at the list on the left, then at the first question on the right.
3. On question 1, pick the option that says "say in the note field". Do not type anything yet.
4. Look at the card for thumbnails of the focus note's pictures.
5. Type a note under question 1: "first note". Press Next.
6. On question 2, pick the recommended option and type "second note". Click question 1 in the list, then question 2 again.
7. On question 3, type only a note, "third note", and pick no option. Read the long option's description to its end.
8. Press `w` (or "What the agent receives" in the footer) and read the box that opens. Then press "Accept · send 3 answers".
9. File a card with `cockpit ask --note <ID> --json <file>`, where the file holds two questions (`parts`) with plain options such as "Yes" and "No" and no `header`. Then press Later.
10. With nothing waiting in the open project, look at the bar.

## Expect

- After step 2: each question in the list is named by its header, not its full text. The right side shows question 1 with each option as a bold label and a muted description. There is no Change or Reply button, and the footer reads Previous, Next question, What the agent receives, Decline, Later and a disabled "Accept · 0 of 3 answered".
- After step 3: the option is selected and question 1 is still on screen. Its note box is amber, the option carries "asks for a note", and the footer says "Question 1 asks for a note that is still empty".
- After step 4: the focus note's pictures show as thumbnails, or, with none, no picture area is drawn.
- After step 5: the amber goes when the note is typed. Next opens question 2, and question 1 in the list shows its chosen answer with "+ note".
- After step 6: the recommended option carries a "recommended" pill and its label does not end with "(Recommended)". Moving to question 1 and back keeps "second note" in question 2's box.
- After step 7: question 3 counts as answered with only its note. The long description is shown whole, with no cut; an option over 600 characters would end with "…".
- After step 8: the box lists the three questions with their options and notes before sending, in the words the agent will receive. The agent's next prompt in the terminal matches the preview word for word, and the note's Decision record line names all three answers and notes.
- After step 9: the card draws with each question named by its first words, options as plain labels with no description, and no pills. It still has note boxes, and Later takes it out of the bar. (A session started before the plugin was rebuilt also gives cards with no headers, but its options still show label and description apart, because the bar splits "label: description" itself.)
- After step 10: the bar shows a green dot, "Nothing waits on you", what the session is working on ("The session is on TASK-…"), any counts in words ("1 to decide"), a prompt in another project named by that project (a click opens it), and Sit through and Ask the agent. It says nothing about how long the session has been on its item; FEAT-0184 left that out.

## Agent pre-walk (2026-11-20, not a mark)

An agent walked steps 1 to 10 in the live harness against its own sidecar, on a copy of `docs/`, with headless Chrome. Edwin's app was not touched. The card was filed against DES-0018, which embeds four pictures. Steps 2 to 9 passed. Step 10 passed except that the harness has no Claude session or second project, so the agent supplied the session's item and a waiting prompt itself. It did not click the project button.

- **Step 8, the terminal half, was not walked.** The harness holds no shell secret, so the sidecar did not send the answer to a session. The answer was recorded as an agent's, not Edwin's. The preview equalled `delivery_text` of the stored card word for word, and the Decision record line named all three answers and notes.
- **Defects found and fixed the same day.** After an answer, the next card's preview box showed the last card's message for up to a quarter of a second. Every preview error also said a restart would fix it. Both were fixed in `renderer.ts`, and the first has a wiring test.
- **Layout fixed the same day.** When a note is owed, the answers now stay on the right as the footer wraps, and the card's header stays in view as the card scrolls.
- **Left as they are.** A card from `cockpit ask` with no `--asked-by` names its asker "claude". A one-question card's Accept is enabled with nothing chosen. Both were true before FEAT-0184.

## Not this check

- That a question is filed as a card at all, and that the answer reaches a later session when the asking one has ended: [[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt|TST-0108]].
- The five answers on other card kinds (an edit, an item to accept): [[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer|TST-0114]]. This check only asserts that Change and Reply are absent from question cards.
- `cockpit withdraw`'s refusal message: TASK-0823's Python tests.

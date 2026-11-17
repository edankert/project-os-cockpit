---
type: "[[test]]"
id: TST-0108
aliases: ["TST-0108"]
title: "An agent asks through the bar with cockpit ask or its question dialog, and gets Edwin's answer as its next prompt, or the next session does"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-11-17
source: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "A Claude session in a cockpit terminal, and the bar above it"
command: ""
last_verified: ""
covers: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"]
issues: []
tasks: ["[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]", "[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]", "[[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder]]", "[[TASK-0768-The-Rule-For-Asking-Is-Proposed-Upstream-And-The-Acceptance-Check-Is-Written]]", "[[TASK-0816-An-Agent-Withdraws-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing]]"]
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
11. Ask Claude to file a card with `cockpit ask --note FEAT-0001 "Keep the old export?"`, then tell it the question no longer applies and to take it back with the command the filing printed.
12. Ask Claude a question with its dialog again, as in step 6, and note the note it names. Answer that card in the bar with Decline. Open the note it named.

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
- Step 11 (added 2026-11-17, TASK-0816): `cockpit ask` prints a `cockpit withdraw <card> --reason …` line. Claude runs it, it says the card is withdrawn and nothing was written into FEAT-0001, and the card leaves the bar. FEAT-0001 gains no line.
- Step 12 (added 2026-11-17, TASK-0816): the bar's status line reads "Declined; nothing written into <note>, which was only a guess". The note gains no Decision record line. The session's next prompt carries the Decline and says it is not written into the note.

## Agent pre-walk, 2026-10-29

This is an agent's walk, not Edwin's, and it marks nothing: the status and `last_verified` are unchanged.

Venue: main at 0044f94. A sidecar on a scratch copy of this repo's `docs/`, started as the shell starts one, with the secret on standard input. Sessions were stood in by the hook events the plugin sends (`/api/agent-hook` with `_cockpit_plugin: true`), as `tests/test_card_delivery.py` does. Answers were sent as the bar sends them (`barAnswerBody`), signed with the secret. For steps 6, 9 and 10 the plugin's own hook code (`desktop/plugin/claude-code/hooks/register.ts`) ran under Claude Code's mod test runner. That runner allows no network, so it was given the real sidecar's `/api/cockpit/state`, and the card body it built was sent on to the real sidecar by hand. No interactive Claude session was started, so nothing was typed into a session and no model's reply was seen. The bar was not seen.

| Step | Walked | Result | What was seen |
| --- | --- | --- | --- |
| 1 | Partly: the command and the card it filed; the bar not seen | Pass | `cockpit ask: card c16a353d5bc6 about FEAT-0001 is in the bar above the terminal.` then `Edwin's answer will arrive as your next prompt and is written into the note. End your turn now.` The card holds note FEAT-0001, the quote, options `CSV`, `JSON (proposed)`, `Markdown`, and `asked_by: agent:claude`. |
| 2 | Yes | Pass | Exit 2: `cockpit ask: a card must name the note it is about: add --note with its ID, such as --note REQ-0109, and quote the passage with --quote`. The card list was unchanged. |
| 3 | Yes, as the bar sends it (accept, option 2), signed | Pass | FEAT-0001 gained `> [!note] Answered in the bar, asked by agent:claude — 2026-10-29 (user:edwin)`, then the question, then `→ Accept — option 2: JSON (proposed)`. |
| 4 | Partly: the delivery waiting for the session; typing it in needs a live session | Pass | One delivery for the asking session: `Edwin answered your card in the cockpit about FEAT-0001 (card c16a353d5bc6): Which file format should the export use?` then `Accept — option 2: JSON (proposed)`. |
| 5 | Yes | Pass | The question appears once in FEAT-0001. |
| 6 | Partly: the plugin's hook code under the mod test runner, and its card body sent to the real sidecar | Pass | The dialog's call was refused, and the model would read `Edwin answers questions in the cockpit, not in this dialog. Your questions were filed as card … about ISS-9902 (the note last opened in this project with cockpit focus) …`. The sidecar filed the card with the dialog's question and three options, and its text says the note was inferred from `cockpit focus`. The terminal and Claude's one-line reply need a live session. |
| 7 | Partly: answered with Reply; typing it in needs a live session | Pass | The delivery for the asking session reads `Edwin answered your card in the cockpit about ISS-9902 …` then `Reply — JSON, with one object per item.` |
| 8 | Partly: hook events for the ended and the new session | Pass | The asking session ended before the answer. The new plugin session's delivery begins `Edwin answered a card an earlier session in this project filed in the cockpit about FEAT-0001`. The ended session got nothing, and a session started without the plugin got nothing. |
| 9 | Partly: the plugin's Stop hook under the mod test runner; whether Claude then files a card needs a live session | Pass | A turn ending `Which export format do you want, CSV or JSON?` was sent back with `You ended your turn with a question for Edwin in the terminal. …`. |
| 10 | Partly, as step 9 | Pass | The second such turn in the same session was not sent back. |

Also walked, not a step: `cockpit ask --wait`. The command printed the answer when it was given (`Accept — option 2: No (proposed)`) and exited 0. The card's delivery then reads `not-sent`, "the agent that asked read it (cockpit ask --wait)", and no prompt was queued for the session, during or after the 6-second hold.

No defect was found.

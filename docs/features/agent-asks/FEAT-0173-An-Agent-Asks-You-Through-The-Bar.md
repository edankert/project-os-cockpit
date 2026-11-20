---
type: "[[feature]]"
id: FEAT-0173
aliases: ["FEAT-0173"]
title: "An agent asks Edwin through the bar with cockpit ask; the answer is written as a dated Decision record line and sent to the session that asked"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-11-20"
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'What the agent does', rule 4, D4, round 3 scenario 2"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "An agent that needs Edwin's judgment files a card with cockpit ask, naming the note, quoting the passage and giving its options or proposal. Edwin's answer is written into the note as a dated Decision record line and sent as a prompt to the session that asked, or, when it has ended, to the next Claude session started with the cockpit plugin in that project's cockpit terminal. In a cockpit terminal, Claude Code's own question dialog becomes a card too."
requirements: []
tasks:
  - "[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]"
  - "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]"
  - "[[TASK-0765-A-Live-Test-Decides-Whether-Refusing-The-Question-Dialog-Works]]"
  - "[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]"
  - "[[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder]]"
  - "[[TASK-0768-The-Rule-For-Asking-Is-Proposed-Upstream-And-The-Acceptance-Check-Is-Written]]"
  - "[[TASK-0789-The-Reviews-Findings-Are-Fixed]]"
  - "[[TASK-0794-What-The-Second-Review-Noticed-Is-Fixed]]"
  - "[[TASK-0816-An-Agent-Withdraws-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (TASK-0816 round 1, two reviewers, clean contexts)"
review_date: 2026-11-17
review_verdict: changes-requested
review_round: "1"
review_response: "The one blocking finding is fixed in TASK-0816: withdrawing now refuses a card Edwin has answered, so an accepted edit waiting for the agent can no longer be taken back and lose his acceptance. The withdraw help, a dialog-card withdraw test and this note's Verification section answer the three low findings."
review_response_date: 2026-11-17
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[FEAT-0158-A-Dispatched-Prompt-Is-Submitted-Not-Typed]]"
  - "[[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
---

# An agent asks you through the bar

## Goal

An agent that needs Edwin's judgment asks through the bar, not at the end of its turn in the terminal. Its card names the note and quotes the passage, so Edwin sees the context before he answers. The answer goes into the note and back to the session that asked.

## Scope

- **`cockpit ask`**, beside `cockpit focus`. The agent names the note, quotes the passage, and gives options with its proposal marked, suggestions, or a free question. Several questions can go as one group ("Send 3 answers"). With `--wait`, the agent stays in its turn until Edwin answers. If the command stops before it has printed the answer, because it was stopped with Ctrl-C or killed, the answer arrives as the session's next prompt instead.
- **The answer is written into the note** as a dated line under its "Decision record" heading (`tools/instructions/DECISIONS.md`), signed by whoever answered (FEAT-0170).
- **The answer is sent back** as a prompt to the session that asked. While that session is still running, the answer waits for it and goes to no other session. If that session has ended, the answer goes to the next Claude session started with the cockpit plugin in the project's cockpit terminal, and the note keeps it.
- **Claude Code's question dialog becomes a card (D4).** In a cockpit terminal the plugin refuses the dialog's tool call, files its questions and options as a card, and tells the agent the answer will come as its next prompt.
- **One reminder per session.** When a turn ends with a question to Edwin and no card was filed, the plugin tells the agent once.
- **An agent takes back a question that has gone out of date** (added 2026-11-17, ISS-0331). `cockpit withdraw <card> --reason …` closes a card its own session asked. The card leaves the bar and nothing is written into the note.
- **Declining a question whose note was guessed writes nothing into that note** (added 2026-11-17, ISS-0331). The question dialog names no note, so the plugin attaches the card to a guessed one; a Decline there would only put an unrelated line in that note's record.
- **The rule goes upstream.** When to ask and how is proposed to project-os for `tools/instructions/COCKPIT.md`, which is template-owned.

## Acceptance

- `cockpit ask` with a note, a quote and three options files a card that appears in the bar with the note open above it.
- `cockpit ask` with no note is refused with a message naming what is missing.
- Answering writes one dated line under the note's "Decision record" heading, naming the question, the answer and who gave it.
- The session that asked receives the answer as its next prompt. If it has ended, the next Claude session started with the cockpit plugin in the project's cockpit terminal receives it. A session started without the plugin, such as one in another terminal, does not: the cockpit cannot type a prompt into it.
- In a cockpit terminal, Claude Code's question dialog does not appear; a card with the same questions and options appears in the bar, and the agent's next prompt carries the answer.
- A turn that ends with a question and no card gets one reminder from the plugin, and only one per session.
- An agent withdraws a card its own session asked, and the card leaves the bar with nothing written into the note. A card another session asked, or one already answered, is refused with the reason.
- Declining a question-dialog card writes no line into the guessed note, and the agent is told the answer was not written there. Every other answer, and a Decline on a note the agent named, still writes its line.

## Findings

- Dispatch submits a prompt to a named session (FEAT-0158), and the plugin reports session events (FEAT-0156). Both are the delivery path.
- The 2026-10-29 incident: a your-sudoku session ended its turn with three questions about REQ-0109 and TASK-0281, two of which named no note.
- **Refusing the question dialog works (D4, TASK-0765).** On Claude Code 2.1.312 with Opus 5.5, a PreToolUse hook refused `AskUserQuestion` in six interactive runs. Every time the agent called the dialog once, did not call it again, and ended its turn. In three of the first five it repeated the questions in the terminal; a last sentence in the refusal ("do not repeat the questions here: say in one line that they wait in the cockpit") stopped that in the sixth. Recommendation, followed: build TASK-0766. Headless `claude -p` does not offer the dialog at all, so the test needs an interactive session.
- **The refusal must come from a classic PreToolUse hook.** A plugin's `tool.check` deny reaches the model as Claude Code's generic "Permission to use AskUserQuestion has been denied", which invites a workaround; a PreToolUse deny reaches it as the plugin's own words.
- **End to end, live (2026-10-29).** With this feature's plugin and sidecar in a scratch project: the dialog became a card about the focused note, Edwin's signed answer was written into the note and arrived as the session's next prompt, the plugin's reminder fired once when the agent then ended asking in text, and an answer given after `/exit` arrived as a new session's first prompt.
- **An inferred note can be the wrong one.** In one run the agent pointed out that the card's note, the project's last focused note, was not the task it was asking about. `cockpit ask --note` names the note the agent means, which is why the reminder and the proposed rule point there first.

## Review

Round 1, 2026-10-29. Two independent reviewers (model:claude-opus-5-5, clean contexts) reviewed commit 78ac0a3. Combined verdict: **changes-requested**. TASK-0789 answers each finding.

| Claim | Combined | What was done |
|---|---|---|
| 1. `cockpit ask --wait` never loses an answer | refuted | If the command stopped (Ctrl-C, or a Bash timeout killed it) and Edwin answered within 10 seconds of its last look, the answer was marked not sent and never typed in. Now the sidecar holds such an answer for 6 seconds. If the waiting command reads it in that time, it is not typed in; if not, it is typed in as the session's next prompt. Ctrl-C also tells the sidecar the command stopped, so the answer goes at once. A sidecar restarted with an answer held holds it once more and then sends it. Tests: the real command killed with SIGKILL, Ctrl-C before and after the answer, a waiter that reads it, a restart. |
| 2. An answer goes only to the session that asked, or the next one | refuted | When the asking session was running but the prompt queue was full, the answer was handed to the next new session as "an earlier session's" card. Now an answer whose asker is still live is given to no other session, and is retried at the asker's next prompt or pause. Test: a full queue, a new session that gets nothing, then the asker's Stop delivering it. |
| 3. The reminder fires only when no card was filed | refuted | Any command containing `cockpit ask` counted, including `--help` and a failed run, and `python -m project_os_cockpit.cli ask` did not. Now a call counts only when it ran `cockpit ask` in either form, did not fail, and printed the line the command prints once the card is filed. Plugin tests cover both forms, help, a failed run, and a run that filed and then failed. |
| 4. Criterion 4, "the next Claude session started in the project" | refuted as worded | Only a session started with the cockpit plugin in a cockpit terminal gets the answer, because only it can have a prompt typed in. Criterion 4, the goal and the Scope now say so. |
| 5. The upstream proposal (TASK-0768) | done since the review | Filed as project-os-dev ISS-0112 on that repo's branch `cockpit-ask-proposal`; recorded here in a1ecb38. No work. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All four blocking findings are fixed. Breaking each failed a test: the held answer's timer (2 tests), the skip for a live asker and its retry at the next prompt or turn end, and the reminder's filed-card check (plugin 81 pass, 2 fail).

Noticed, not findings: a narrow race can deliver an answer both to a waiting `cockpit ask --wait` and as a prompt; the hold runs outside `card_delivery_lock`; Ctrl-C's stop-waiting post may not print its message if the sidecar is unreachable. These are fixed in TASK-0794.

### TASK-0816, round 1, 2026-11-17: changes-requested

Two independent reviewers (model:claude-opus-5-5, clean contexts) reviewed commit bcb13dc0, which adds `cockpit withdraw` and stops a Decline on a guessed note from writing into it. One approved. The other refuted criterion 7's "a card already answered is refused": an edit card Edwin had accepted stays open until the agent makes the edit, and its session could withdraw it, losing his acceptance unrecorded. The combined verdict is the stricter one.

| Finding | What was done |
|---|---|
| An accepted edit could be withdrawn (medium) | `CardStore.withdraw` refuses any card that carries an answer. `test_an_accepted_edit_cannot_be_withdrawn_by_the_agent` fails with the check removed. |
| The withdraw help named only question cards (low) | It now says any card this session filed that Edwin has not answered. |
| No test withdrew a card the question dialog filed (low) | `test_a_card_the_question_dialog_filed_is_withdrawn_by_its_session`. |
| No Verification section here (low) | Added below. |
| Noticed, not changed | A question-dialog card states no assumption, so it never lapses and no lapse line reaches a guessed note (`card_lapse.why_not`). The withdraw route trusts the session ID it is sent; it is reachable only from this Mac, as every card route is. TST-0108's steps 11 and 12 wait for Edwin's walk. |

## Verification

- 2026-11-17, TASK-0816 and its review fixes: Python full suite 2,718 passed and 17 skipped on bcb13dc0; after the review fixes, the card, edit, withdraw and remote-refusal tests pass (102). Desktop 530 passed, plugin 83 passed.

## Open questions

- None open. TASK-0767 decided the reminder (a Stop hook's block, once per session), and TASK-0766 decided the dialog's note (the last focused note, then the snapshot's focus item).

## Tasks

TASK-0763 to TASK-0768; the order is in `plan/PLAN.md`. TASK-0816 (2026-11-17) adds withdrawing and the Decline rule for ISS-0331.

## Decision record

> [!note] Accepted at review — 2026-10-29 (user:edwin)
> Answered in the bar, asked by agent:claude: Accept FEAT-0173 at review: An agent asks Edwin through the bar with cockpit ask; the answer is written as a dated Decision record line and sent to the session that asked

> [!note] Answered in the bar, asked by agent:claude — 2026-11-20 (user:edwin)
> Shall I build the redesigned bar shown in the mock?
> → Accept — option 1: Build it all: first the note box with the two fixes, then the new layout and the quiet bar (proposed)

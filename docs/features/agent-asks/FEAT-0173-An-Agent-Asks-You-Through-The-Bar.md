---
type: "[[feature]]"
id: FEAT-0173
aliases: ["FEAT-0173"]
title: "An agent asks Edwin through the bar with cockpit ask; the answer is written as a dated Decision record line and sent to the session that asked"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'What the agent does', rule 4, D4, round 3 scenario 2"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "An agent that needs Edwin's judgment files a card with cockpit ask, naming the note, quoting the passage and giving its options or proposal. Edwin's answer is written into the note as a dated Decision record line and sent as a prompt to the session that asked, or to the next session in that project when it has ended. In a cockpit terminal, Claude Code's own question dialog becomes a card too."
requirements: []
tasks:
  - "[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]"
  - "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]"
  - "[[TASK-0765-A-Live-Test-Decides-Whether-Refusing-The-Question-Dialog-Works]]"
  - "[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]"
  - "[[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder]]"
  - "[[TASK-0768-The-Rule-For-Asking-Is-Proposed-Upstream-And-The-Acceptance-Check-Is-Written]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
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

- **`cockpit ask`**, beside `cockpit focus`. The agent names the note, quotes the passage, and gives options with its proposal marked, suggestions, or a free question. Several questions can go as one group ("Send 3 answers"). With `--wait`, the agent stays in its turn until Edwin answers.
- **The answer is written into the note** as a dated line under its "Decision record" heading (`tools/instructions/DECISIONS.md`), signed by whoever answered (FEAT-0170).
- **The answer is sent back** as a prompt to the session that asked. If that session has ended, it goes to the next session in the project, and the note keeps it.
- **Claude Code's question dialog becomes a card (D4).** In a cockpit terminal the plugin refuses the dialog's tool call, files its questions and options as a card, and tells the agent the answer will come as its next prompt.
- **One reminder per session.** When a turn ends with a question to Edwin and no card was filed, the plugin tells the agent once.
- **The rule goes upstream.** When to ask and how is proposed to project-os for `tools/instructions/COCKPIT.md`, which is template-owned.

## Acceptance

- `cockpit ask` with a note, a quote and three options files a card that appears in the bar with the note open above it.
- `cockpit ask` with no note is refused with a message naming what is missing.
- Answering writes one dated line under the note's "Decision record" heading, naming the question, the answer and who gave it.
- The session that asked receives the answer as its next prompt. If it has ended, the next Claude session started in the project receives it.
- In a cockpit terminal, Claude Code's question dialog does not appear; a card with the same questions and options appears in the bar, and the agent's next prompt carries the answer.
- A turn that ends with a question and no card gets one reminder from the plugin, and only one per session.

## Findings

- Dispatch submits a prompt to a named session (FEAT-0158), and the plugin reports session events (FEAT-0156). Both are the delivery path.
- The 2026-10-29 incident: a your-sudoku session ended its turn with three questions about REQ-0109 and TASK-0281, two of which named no note.
- **Refusing the question dialog works (D4, TASK-0765).** On Claude Code 2.1.312 with Opus 5.5, a PreToolUse hook refused `AskUserQuestion` in six interactive runs. Every time the agent called the dialog once, did not call it again, and ended its turn. In three of the first five it repeated the questions in the terminal; a last sentence in the refusal ("do not repeat the questions here: say in one line that they wait in the cockpit") stopped that in the sixth. Recommendation, followed: build TASK-0766. Headless `claude -p` does not offer the dialog at all, so the test needs an interactive session.
- **The refusal must come from a classic PreToolUse hook.** A plugin's `tool.check` deny reaches the model as Claude Code's generic "Permission to use AskUserQuestion has been denied", which invites a workaround; a PreToolUse deny reaches it as the plugin's own words.
- **End to end, live (2026-10-29).** With this feature's plugin and sidecar in a scratch project: the dialog became a card about the focused note, Edwin's signed answer was written into the note and arrived as the session's next prompt, the plugin's reminder fired once when the agent then ended asking in text, and an answer given after `/exit` arrived as a new session's first prompt.
- **An inferred note can be the wrong one.** In one run the agent pointed out that the card's note, the project's last focused note, was not the task it was asking about. `cockpit ask --note` names the note the agent means, which is why the reminder and the proposed rule point there first.

## Open questions

- None open. TASK-0767 decided the reminder (a Stop hook's block, once per session), and TASK-0766 decided the dialog's note (the last focused note, then the snapshot's focus item).

## Tasks

TASK-0763 to TASK-0768; the order is in `plan/PLAN.md`.

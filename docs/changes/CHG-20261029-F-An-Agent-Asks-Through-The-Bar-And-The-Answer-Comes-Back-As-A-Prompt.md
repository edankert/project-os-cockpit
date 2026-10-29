---
type: "[[change]]"
id: CHG-20261029-F-An-Agent-Asks-Through-The-Bar-And-The-Answer-Comes-Back-As-A-Prompt
title: "An agent asks Edwin with cockpit ask or its question dialog, and his answer comes back as its next prompt, or the next session's; a turn that ends asking in the terminal is sent back once"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]", "[[TASK-0765-A-Live-Test-Decides-Whether-Refusing-The-Question-Dialog-Works]]", "[[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card]]", "[[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder]]", "[[TASK-0768-The-Rule-For-Asking-Is-Proposed-Upstream-And-The-Acceptance-Check-Is-Written]]"]
commit: "78ac0a3"
pr: ""
impacts: ["src/project_os_cockpit/cli.py", "src/project_os_cockpit/server.py", "src/project_os_cockpit/cards.py", "desktop/plugin/claude-code/hooks/register.ts", "tests/test_cli_ask.py", "tests/test_card_delivery.py", "desktop/plugin/claude-code/tests/ask-dialog.test.ts", "desktop/plugin/claude-code/tests/reminder.test.ts"]
platforms: []
issues: []
features: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]", "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
---

# An agent asks through the bar, and the answer comes back as a prompt

**What an agent can do.** `cockpit ask` files a card for the bar from any terminal in the project:

```
cockpit ask --note REQ-0109 --quote "…" --option A --option "*B" --option C "Which entitlement?"
```

- `--note` is required. Without it the command fails and says so; with a note the project does not have, it prints the sidecar's refusal.
- A leading `*` marks the agent's proposal, shown as "B (proposed)". `--heading` stands in for `--quote`. `--assume`, `--reserved` and `--destructive` set what FEAT-0178 reads.
- `--json <file>` (or `-` for standard input) carries any of the card's fields, so several questions go as `parts` and a later kind's `payload` needs no new flag.
- The card names the asking session from `CLAUDE_CODE_SESSION_ID`, which Claude Code sets in every command it runs; `--session` overrides it.
- `--wait` keeps the agent in its turn until the card is answered or lapses, then prints the answer. Ctrl-C stops waiting and leaves the card open. While it waits the answer is not also typed in as a prompt.

**What happens to the answer.** A signed answer still goes to the asking session as its next prompt while that session is live (FEAT-0172). New:

- If the asking session has ended, the answer waits. The next Claude session the cockpit plugin starts in the project receives every waiting answer as its first prompts, oldest first. The prompt says the card was an earlier session's.
- A session that ends before its answer is typed in leaves the answer waiting again. Its held delivery is cancelled, so a resumed session cannot also run it. An answer the plugin had already started submitting is left alone, because its turn may have run.
- An answer is given to one session only.

**Claude Code's question dialog becomes a card** in a cockpit terminal (DES-0018 D4). The plugin refuses `AskUserQuestion` from PreToolUse and files its questions and options as one card. The card is about the note last opened with `cockpit focus`, else the snapshot's focus item, and it says the note was inferred. The agent is told the answer comes as its next prompt, and to say so in one line and end its turn. With no note to name, no sidecar, or a deny from the person's own hook, the dialog shows as before.

**One reminder per session.** When a turn ends asking Edwin something in the terminal (a question, or "tell me which", in the last three lines) and no card was filed, the plugin's Stop hook sends the agent back once with how to file it. Claude Code shows this as "Stop hook error:".

**Routes.** `GET /api/cockpit/cards?card_id=<id>` answers one card or 404; `&waiting=1` marks the asking agent as waiting. The hook-ingest route now hands out waiting answers on a plugin's SessionStart and takes them back on SessionEnd.

**Evidence.**
- A live test on Claude Code 2.1.312 refused the dialog in six interactive runs. The agent never called it twice and always ended its turn (TASK-0765).
- An end-to-end run in a scratch project, with this branch's plugin and sidecar, showed the whole path: the dialog became a card, the answer came back as a prompt, the reminder fired once, and an answer given after `/exit` reached the next session (TASK-0766).
- The reminder's rule was scored against 248 turn ends from 20 transcripts: 7 false alarms and 6 misses among 93 that asked (TASK-0767).

**Tests.** `tests/test_cli_ask.py` (11) and `tests/test_card_delivery.py` (8); the plugin's `ask-dialog.test.ts` (13) and `reminder.test.ts` (10), with the plugin's suite at 79.

**Not yet.**
- `cockpit ask` exists only where this package is installed. The cockpit repo's `.venv` gets it on merge, and the fleet gets it when `release-to-project-os.sh` next runs. Until then the reminder also tells the agent to use its question dialog.
- The rule for when to ask is written for project-os in TASK-0768 and not yet carried upstream.
- Edwin has not walked TST-0108.

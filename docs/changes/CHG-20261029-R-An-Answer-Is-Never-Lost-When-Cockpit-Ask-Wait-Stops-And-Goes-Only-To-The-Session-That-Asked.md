---
type: "[[change]]"
id: CHG-20261029-R-An-Answer-Is-Never-Lost-When-Cockpit-Ask-Wait-Stops-And-Goes-Only-To-The-Session-That-Asked
title: "An answer is never lost when cockpit ask --wait stops, and never goes to another session while the one that asked is running; the reminder counts only a run that filed a card"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0789-The-Reviews-Findings-Are-Fixed]]"]
commit: "7345f81"
pr: ""
impacts: ["src/project_os_cockpit/server.py", "src/project_os_cockpit/cli.py", "desktop/plugin/claude-code/hooks/register.ts", "tests/test_cli_ask.py", "tests/test_card_delivery.py", "desktop/plugin/claude-code/tests/reminder.test.ts"]
platforms: []
issues: []
features: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261029-F-An-Agent-Asks-Through-The-Bar-And-The-Answer-Comes-Back-As-A-Prompt]]", "[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# An answer is never lost when `cockpit ask --wait` stops, and goes only to the session that asked

Three fixes from FEAT-0173's first review. Edwin's answer to an agent's card now always reaches that agent, either through the `cockpit ask --wait` command or as the session's next prompt. It no longer goes to a different session while the one that asked is still running. And the plugin's one reminder per session is no longer spent on a `cockpit ask` that filed nothing.

**When `cockpit ask --wait` stops just before Edwin answers.** Before, an answer given within 10 seconds of the command's last look was marked "not sent", on the assumption that the command would print it. If the command had been stopped with Ctrl-C, or killed by a Bash timeout, nobody received the answer.

- Now the sidecar holds such an answer for 6 seconds (`CARD_WAITER_GRACE_SECONDS`). The command looks every 2 seconds, so a running command reads it in time, and it is then not typed in as well.
- If the command does not read it in that time, the sidecar types it in as the session's next prompt. A killed command needs to do nothing for this to happen.
- Ctrl-C now tells the sidecar the command stopped waiting (`POST /api/cockpit/cards/stop-waiting`). An answer given after that, or one already being held, is typed in at once.
- A sidecar restarted while an answer was held holds it once more, then sends it on.
- While it is held, the card's `delivery.state` in `GET /api/cockpit/cards` reads `held-for-waiter`. The bar does not show it.

**When the session that asked is running but its prompt queue is full.** Before, the answer was kept waiting and then handed to the next new session, which was told it was "an earlier session's" card although the asker was still running. Now an answer whose asking session is still live is given to no other session. It is tried again at that session's next prompt or pause, once the queue has room. An answer whose asker has ended still goes to the next session, as before.

**The reminder.** The plugin sends a turn that ends asking Edwin in the terminal back once, unless the turn filed a card. Before, any command containing `cockpit ask` counted as a filed card: `cockpit ask --help` and a run the sidecar refused did, and `python -m project_os_cockpit.cli ask` did not. Now a call counts only when it ran `cockpit ask` in either form, did not fail, and printed "cockpit ask: card … is in the bar", the line the command prints once the card is filed.

**Wording.** FEAT-0173's criterion 4 now says what is built: when the asking session has ended, the answer goes to the next Claude session started with the cockpit plugin in the project's cockpit terminal.

Tests: `pytest` on 14 card, delivery, agent-hook and CLI files, 232 passed; the plugin suite, 83 passed. Twelve mutations (each fix broken on purpose) each fail a test.

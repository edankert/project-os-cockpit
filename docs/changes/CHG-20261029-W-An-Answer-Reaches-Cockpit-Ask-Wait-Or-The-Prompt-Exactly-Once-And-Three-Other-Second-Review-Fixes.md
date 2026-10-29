---
type: "[[change]]"
id: CHG-20261029-W-An-Answer-Reaches-Cockpit-Ask-Wait-Or-The-Prompt-Exactly-Once-And-Three-Other-Second-Review-Fixes
title: "An answer reaches cockpit ask --wait or the session's next prompt exactly once, an editor's delete-and-rewrite save keeps a waiting edit, an overturned lapse says whether the lapse was sent, and the notes and tests the second review questioned are corrected"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0794-What-The-Second-Review-Noticed-Is-Fixed]]", "[[TASK-0795-What-The-Second-Review-Noticed-Is-Fixed]]", "[[TASK-0796-What-The-Second-Review-Noticed-Is-Fixed]]", "[[TASK-0797-What-The-Second-Review-Noticed-Is-Fixed]]"]
commit: "822c789"
pr: ""
impacts: ["src/project_os_cockpit/server.py", "src/project_os_cockpit/cli.py", "src/project_os_cockpit/cards.py", "src/project_os_cockpit/card_edit.py"]
platforms: []
issues: []
features: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]", "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]", "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]", "[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261029-R-An-Answer-Is-Never-Lost-When-Cockpit-Ask-Wait-Stops-And-Goes-Only-To-The-Session-That-Asked]]", "[[CHG-20261029-U-The-Review-Of-FEAT-0174-Is-Answered]]", "[[CHG-20261029-V-The-Bar-Writes-The-Release-Test-Pages-Words-And-Its-Review-Findings-Are-Fixed]]", "[[CHG-20261029-Q-A-Lapsed-Question-Can-Be-Left-And-Never-Hides-A-New-One]]"]
---

# An answer reaches cockpit ask --wait or the prompt exactly once, and three other fixes from the second review

The second review approved FEAT-0173, FEAT-0174, FEAT-0175 and FEAT-0178 and noticed small defects in the code they changed. None blocked the approvals. Each had a known cause and is fixed here.

**What the agent sees (FEAT-0173, TASK-0794).**
- An answer is given to an agent once, never twice. An agent running `cockpit ask --wait` looks at its card every two seconds. A look that landed while Edwin's answer was being written into the note saw the answer before the sidecar had decided where it goes. The command printed it, and the sidecar then typed it in as the next prompt too. Now the answer route holds the delivery lock from marking the card answered until its delivery is decided, and the look takes the same lock. A look therefore sees the card before the answer or after its delivery is decided.
- If the answer had already been typed in as the session's next prompt before the command's look, the command says so and does not print it again. An answer that no session has been given yet is the waiting command's, and no later session is given it.
- Ctrl-C always prints "stopped waiting". When the cockpit cannot be told, because it is unreachable, the request timed out or the reply was cut short, the message says the cockpit could not be told and that the answer will still arrive as the next prompt. A look that times out counts as a missed look instead of ending the command with a traceback.

**What Edwin sees (FEAT-0174, TASK-0795).** A waiting edit card stays when an editor saves its note by deleting the file and writing it again. Before, a read in that instant withdrew the card as "note gone". Now the sidecar looks again half a second later, on a timer thread, and withdraws the card only if the note is still missing.

**What the session sees (FEAT-0178, TASK-0797).** When Edwin overturns a lapsed card, the answer's message no longer claims the session "was told" about the lapse. When he overturns it, the card records whether the lapse had been sent to a session, and to which. The message then says the lapse was sent to you, was sent to another session, or was sent to no session and never will be.

**Notes and tests corrected.**
- FEAT-0174's Verification section gave `tests/test_card_edit.py` 25 tests; it had 38. It now gives this run's counts. The design refusal test asserted any status from 400 up; it now asserts 400 and the route's message.
- FEAT-0175's Review table row 5 and TASK-0793 item 5 said the bar's last card names an issue that no longer applies. The line is in the answer's text, which Edwin reads in the test note's Decision record. Both now say so. Two node tests now fail if the search for a step runs past the end of the Steps section, or stops falling back to the whole note when the Steps section is empty (TASK-0796).
- A comment in `server.py` and FEAT-0178's Review table named `CockpitServer.run`; the class is `DocsServer`. TST-0113 step 6 now files card F before ending the session, as its Setup says.

**Verification.** The card, CLI and delivery test files (14 files, `tests/test_card*.py`, `tests/test_cli_ask.py`, `tests/test_cli_signal.py`, `tests/test_agent_hooks.py`, `tests/test_deliveries.py`, `tests/test_escalation.py`): 299 passed. The desktop suite: 495 passed. Fifteen deliberate breaks of the fixes were tried, and 14 fail a test. The one that does not removes `after_card_answer`'s own lock. Every caller of that function already holds the lock, so no test can tell the difference; the lock stays for a future caller.

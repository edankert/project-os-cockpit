---
type: "[[task]]"
id: TASK-0794
aliases: ["TASK-0794"]
title: "What the second review noticed is fixed: an answer reaches cockpit ask --wait or the session's next prompt, exactly once"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-two review of FEAT-0173 by two clean-context reviewers, 2026-10-29"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "S"
due: ""
depends: ["[[TASK-0789-The-Reviews-Findings-Are-Fixed]]"]
blocks: []
related: []
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# What the second review noticed is fixed: an answer reaches cockpit ask --wait or the session's next prompt, exactly once

The second review approved FEAT-0173 and noticed three small defects in the code TASK-0789 changed. None blocked the approval. Each has a known cause, so each is fixed here.

## Definition of Done
- [x] 1. **An answer is not given twice when `cockpit ask --wait` looks at the wrong moment.** Answering a card first marks it answered, then writes the note, then decides where the answer goes. A look by the waiting command in between saw an answered card with no hold yet: it printed the answer, and the sidecar then typed it in as well. The answer route now does all three under the lock the look takes, so the look sees the card before the answer or after its delivery is decided. A look that finds the answer already sent to the session as a prompt says so instead of printing it again; an answer still waiting for a session is the command's, and no later session is given it. Two tests force a look into the wrong moment: one while the note is being written, one while a first look is marking the command as waiting.
- [x] 2. **The hold for a waiting command is set under the delivery lock.** `after_card_answer` read the waiter and set the hold without the lock that `release_held_answer` takes. It now takes it. Its callers, the answer route and the lapse sweep, now hold the lock already, so no test can tell this lock apart; it guards a future caller.
- [x] 3. **Ctrl-C prints "stopped waiting" even when the cockpit cannot be told.** `_post_json` lets a timeout or a dropped connection through as `OSError`, and a garbled reply as `http.client.HTTPException`. Ctrl-C now catches those, prints the message, and says the cockpit could not be told. A look that times out the same way counts as a missed look instead of ending the command with a traceback. Tested with an unreachable cockpit, a timeout, a reset connection and a reply cut short.

## Files it touches
- `src/project_os_cockpit/server.py`, `src/project_os_cockpit/cli.py`.
- `tests/test_cli_ask.py`.

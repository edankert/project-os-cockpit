---
type: "[[task]]"
id: TASK-0789
aliases: ["TASK-0789"]
title: "The review's findings are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]], 'Review'"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]", "[[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended]]", "[[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder]]"]
blocks: []
related: []
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# The review's findings are fixed

Two reviewers read commit 78ac0a3 from a clean context. Their five findings are in FEAT-0173's "Review" table; this task fixes the four that need work and records the fifth.

## Definition of Done
- [x] **An answer is never lost when `cockpit ask --wait` stops.** If the waiting command is killed, or stopped with Ctrl-C, just before Edwin answers, the answer is still typed in as the session's next prompt. The sidecar holds the answer for a few seconds for the waiting command; if the command does not collect it in that time, the sidecar sends it as a prompt. Ctrl-C also tells the sidecar the command stopped waiting. A waiting command that does collect it is not also sent the prompt.
- [x] **An answer whose asking session is still running waits for that session.** When the asking session's prompt queue is full, the answer is kept for it and retried at its next prompt or pause (`UserPromptSubmit` or `Stop`), not handed to the next new session as "an earlier session's" card.
- [x] **The reminder counts only a `cockpit ask` that filed a card.** A run that failed, or `cockpit ask --help`, does not count; `python -m project_os_cockpit.cli ask` does. A call counts when it did not fail and printed the line `cockpit ask` prints once the card is filed. (`python -m project_os_cockpit ask`, the form the review named, starts the render server and fails; the plugin matches it too, but only a run that prints the filed line counts.)
- [x] **Criterion 4 says what is built.** The answer to an ended session's card goes to the next Claude session started with the cockpit plugin in a cockpit terminal.
- [x] **The upstream proposal is recorded.** TASK-0768 filed it as project-os-dev ISS-0112 on the branch `cockpit-ask-proposal` (a1ecb38 here).

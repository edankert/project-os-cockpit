---
type: "[[plan]]"
title: "Delivery plan: an agent asks you through the bar"
status: active
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: an agent asks you through the bar

Six tasks. The command and the delivery come first; the dialog work waits for a live test.

## Delivery sequence
1. [[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal|TASK-0763]]: `cockpit ask`, with `--wait`.
2. [[TASK-0764-An-Answer-Reaches-The-Next-Session-When-The-One-That-Asked-Has-Ended|TASK-0764]]: an answer reaches the next session when the one that asked has ended. Can run beside 1; both touch `server.py`, in different functions.
3. [[TASK-0765-A-Live-Test-Decides-Whether-Refusing-The-Question-Dialog-Works|TASK-0765]]: the live test for D4. No code; can run at any time.
4. [[TASK-0766-In-A-Cockpit-Terminal-The-Question-Dialog-Becomes-A-Card|TASK-0766]]: the dialog becomes a card, only if 3 says the refusal works.
5. [[TASK-0767-A-Turn-That-Ends-With-A-Question-Gets-One-Reminder|TASK-0767]]: one reminder per session. Same plugin file as 4, so after it.
6. [[TASK-0768-The-Rule-For-Asking-Is-Proposed-Upstream-And-The-Acceptance-Check-Is-Written|TASK-0768]]: the rule proposed upstream, and the acceptance check.

## Dependencies
- **Hard:** FEAT-0172's TASK-0756 (the card store).
- No renderer file is touched, so this feature can run beside FEAT-0172's remaining renderer work.

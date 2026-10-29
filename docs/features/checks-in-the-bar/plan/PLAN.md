---
type: "[[plan]]"
title: "Delivery plan: a list of checks is walked in the bar"
status: draft
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: a list of checks is walked in the bar

Three tasks in a line: the card, the walk, and the write.

## Delivery sequence
1. [[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card|TASK-0773]]: a test note's steps become a checks card; decides which writer the bar calls.
2. [[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time|TASK-0774]]: the bar walks the steps one at a time.
3. [[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue|TASK-0775]]: Send writes the walk page's ledger events, and a fail drafts an issue at triage.

## Dependencies
- **Hard:** FEAT-0172's TASK-0761. Does not need FEAT-0173.
- Touches only its own new files plus `ledger.py` (read), so it can run beside FEAT-0174 and FEAT-0176.

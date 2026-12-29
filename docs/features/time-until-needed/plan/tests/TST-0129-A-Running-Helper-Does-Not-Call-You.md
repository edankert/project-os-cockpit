---
type: "[[test]]"
id: TST-0129
aliases: ["TST-0129"]
title: "A turn that ends while a helper works does not call you, and one that needs you does"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TASK-0850-A-Running-Helper-Does-Not-Make-The-Cockpit-Say-You-Are-Needed]]"]
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
scope: feature
level: unit
entrypoint: ".venv/bin/pytest tests/test_helper_running.py -q && cd desktop && npm run build && node --test tests/helper-running.test.mjs"
command: ".venv/bin/pytest tests/test_helper_running.py -q && cd desktop && npm run build && node --test tests/helper-running.test.mjs"
last_verified: ""
covers: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
issues: []
tasks: ["[[TASK-0850-A-Running-Helper-Does-Not-Make-The-Cockpit-Say-You-Are-Needed]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# A running helper does not call you

## Purpose

This test proves when the cockpit says Edwin is needed after a turn has ended: not while a helper works, and always for a permission prompt, a question, an estimate the agent finished itself, or the last helper being done. It also proves that the prompt queue still delivers while a helper works.

## Procedure

- Run `.venv/bin/pytest tests/test_helper_running.py -q && cd desktop && npm run build && node --test tests/helper-running.test.mjs` from the repo root. The Python cases are what the sidecar serves; the desktop cases are the notification, the dot, the fleet row and the prompt queue.
- Run `claude plugin test desktop/plugin/claude-code` for the case that the cockpit plugin passes `background_tasks` on. The installed command hook's case is in the Python file.

## Expected results

- Every case passes.

## Adequacy (who verifies this test?)

- The implementer removed each rule one at a time in a copy on 2026-12-29, and a test failed each time. The first pass found no test for a card filed by another session, and one was added.

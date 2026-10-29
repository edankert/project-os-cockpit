---
type: "[[change]]"
id: CHG-20261029-A-Permission-Prompt-Waits-For-The-Cockpit-Until-It-Is-Answered
title: "A permission prompt waits for the cockpit until it is answered, and goes to the terminal only when the cockpit stops answering"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0752-A-Permission-Prompt-Waits-For-The-Cockpit-Until-It-Is-Answered]]"]
commit: "941a499"
pr: ""
impacts: ["desktop/plugin/claude-code/hooks/register.ts", "desktop/src/ipc/sidecar.ts", "desktop/src/ipc/approvals.ts", "desktop/src/types.ts", "desktop/src/renderer/renderer.ts", "src/project_os_cockpit/__main__.py", "src/project_os_cockpit/server.py", "src/project_os_cockpit/approvals.py"]
platforms: []
issues: []
features: ["[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# A permission prompt waits for the cockpit until it is answered

## Summary

A permission prompt shown in a project card now stays answerable until you answer it. Before, the cockpit had 5 seconds; after that the prompt moved to the terminal's own dialog and the card lost its buttons. Edwin, 2026-10-29: "can we remove that timeout from the prompt, not sure why we would want this?"

While the cockpit waits, Claude Code shows no dialog in the terminal. That was the reason for the 5 s limit: it let a person at the terminal answer there. Now the cockpit is where a prompt is answered, which is where DES-0018 is heading.

The prompt still goes to the terminal in three cases:

- **The cockpit stops answering.** Eight reads in a row fail, about 2 s: the app quit, or the project's sidecar died. Scattered failed reads do not count; the eight must be in a row.
- **The turn ends.** Esc, Stop, or your next prompt closes the record.
- **A limit the workspace set runs out.** `approvalWaitMs` in `workspaces.json` still works: 0 turns cockpit answering off, and a positive number is a limit in milliseconds (at most 30000). Only the default changed, from 5000 to no limit.

A sidecar started from a terminal, without the shell's secret, now offers nothing to the cockpit, because nobody can press Approve there. A card handed to the terminal says "Answer in the terminal: Claude stopped waiting for the cockpit" instead of quoting a wait of 5 s.

## Risk scan

One applies: a contract changes. The shell, the sidecar and the plugin pass "no limit" as `null` in `approval_wait_ms` and `wait_ms`. All three ship together in this repo. A plugin from before this change reads `null` as 0 and leaves the prompt to the terminal at once, which is safe. A session can now wait on the cockpit for as long as nobody answers; the project card's red dot and the record's 1-hour escalation (`approvals.POLICY`) are what make that visible, as before.

## Verification

- Plugin (`claude plugin test desktop/plugin/claude-code`), 56 passed. New: it waits two minutes and a later click answers; it goes to the terminal about 2 s after the sidecar stops answering, not before; scattered failed reads do not send it; a closed record sends it at once. 5 mutations each fail a test.
- `tests/test_shell_secret.py`, `tests/test_approval_ask.py`: absent or `null` is no limit; a set limit comes back as set; no secret means nothing is offered; the record says there is no limit. 4 mutations each fail a test.
- Desktop: `shell-secret.test.mjs` (the shell sends `null`) and `approval-card.test.mjs` (the card's new note); 370 passed. 2 mutations each fail a test.
- [[TST-0096-A-Permission-Prompt-Is-Answered-From-The-Needs-You-Card]] steps 4 and 5 are rewritten for Edwin to walk: no dialog for thirty seconds, then quitting the app hands the prompt to the terminal.

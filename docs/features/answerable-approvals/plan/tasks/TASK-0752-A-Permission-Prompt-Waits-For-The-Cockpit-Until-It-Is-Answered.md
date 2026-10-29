---
type: "[[task]]"
id: TASK-0752
aliases: ["TASK-0752"]
title: "A permission prompt offered to the cockpit waits until it is answered, and goes to the terminal only when the cockpit stops answering"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Edwin 2026-10-29: 'also can we remove that timeout from the prompt, not sure why we would want this?'"]
parent: "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
effort: S
depends: []
blocks: []
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[TASK-0739-A-Permission-Prompt-Sits-In-Its-Project-Card-Under-Its-Worker]]"]
tests: ["[[TST-0096-A-Permission-Prompt-Is-Answered-From-The-Needs-You-Card]]"]
tags: [task, approvals, plugin]
---

# A permission prompt waits for the cockpit until it is answered

## Definition of Done

- [x] With no `approvalWaitMs` on the workspace, the plugin waits for the cockpit's answer with no time limit. Today it waits 5 s, then the prompt leaves the cockpit for the terminal's own dialog.
- [x] The prompt still goes to the terminal when the cockpit cannot answer: the sidecar stops responding for about 2 s (the app quit, the sidecar died), or the turn is interrupted.
- [x] `approvalWaitMs` set on a workspace keeps working as before: 0 turns cockpit answering off, a positive number is a limit in milliseconds (at most 30000).
- [x] A card handed to the terminal no longer quotes a wait of 5 s it did not have; it says the session stopped waiting for the cockpit.
- [x] Tests cover the wait with no limit, the hand-back when the sidecar goes away, and the setting's three values; a mutation fails a test.

## Steps

- [x] Shell: `approvalWaitMs` absent means no limit, sent to the sidecar as `approval_wait_ms: null`.
- [x] Sidecar: read `null` as no limit, and answer an ask with `wait_ms: null`.
- [x] Plugin: wait while `wait_ms` is `null`; count failed reads and hand back after 8 in a row (8 × 250 ms).
- [x] Renderer: the handed-back note.

## Notes

The 5 s wait was Edwin's choice on 2026-10-14 (FEAT-0159 plan, "The wait"), so that a person at the terminal still got its dialog. While the plugin waits, Claude Code shows nothing in the terminal: the dialog appears only when the hook returns the original `ask`. With no limit, the cockpit (the project card, and the bar DES-0018 proposes) is where a prompt is answered, and the terminal shows no dialog for it. Claude Code's 10 s hook limit does not count time spent in `$.http.fetch` or `$.clock.sleep` (plan, "What Claude Code does"), so waiting longer is allowed.

## Outcome (2026-10-29)

Done ([[CHG-20261029-A-Permission-Prompt-Waits-For-The-Cockpit-Until-It-Is-Answered]]). The card's note says "Claude stopped waiting", not "the session": TASK-0739's test keeps the word session off a project card. Eleven mutations across the plugin, shell and sidecar each fail a test. TST-0096 steps 4 and 5 are rewritten for Edwin's walk.

---
type: "[[task]]"
id: TASK-0863
aliases: ["TASK-0863"]
title: "The two-minute wait test passes on a slower machine"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-12-29
updated: "2026-12-29"
source: ["GitHub's Mac check on ffbaaff0: https://github.com/edankert/project-os-cockpit/actions/runs/52606553576"]
parent: "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0752-A-Permission-Prompt-Waits-For-The-Cockpit-Until-It-Is-Answered]]"]
tests: ["[[TST-0096-A-Permission-Prompt-Is-Answered-From-The-Needs-You-Card]]"]
---

# The two-minute wait test passes on a slower machine

GitHub's Mac check failed on one plugin test, "it waits as long as the person takes, and their click answers". The test proves that a permission prompt still waits for the cockpit after two minutes. It moves a fake clock forward in 480 steps of 250 ms. A step takes about 12 ms on GitHub's Mac, so the test needs about 6 s there, and Claude Code stops a test after 5 s. On Edwin's Mac it takes 3.8 s, so it also fails there now and then.

The prompt itself behaves correctly. Only the test is too slow.

## Definition of Done

- [x] The test still covers two minutes of waiting and takes half as long as before.
- [x] The test fails when the wait has a limit of one minute.
- [x] All plugin tests pass.

## Outcome

The clock now moves one second per step, so 120 steps cover the two minutes. The test takes about 2 s on Edwin's Mac instead of 3.8 s. The same ratio gives about 3 s on GitHub's Mac; only the next push can confirm that. With a limit of one minute put into the test, it failed as it should. All 88 plugin tests pass.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> May I push the test fix to GitHub?
> → Accept — option 1: Yes, push it: GitHub runs its checks again (proposed)

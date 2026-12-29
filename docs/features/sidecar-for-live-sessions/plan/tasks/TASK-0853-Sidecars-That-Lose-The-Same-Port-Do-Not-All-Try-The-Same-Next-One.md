---
type: "[[task]]"
id: TASK-0853
aliases: ["TASK-0853"]
title: "Sidecars that lose the same port do not all try the same next one"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: "2026-12-29"
source: ["Found by the main session on 2026-12-29 while closing out FEAT-0189."]
parent: "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0784-A-Sidecar-Started-Beside-Another-Never-Takes-Its-Port-Or-Its-Health-Check]]"]
tests: []
---

# Sidecars that lose the same port do not all try the same next one

When several sidecars (the small server each project has) start at the same moment, each takes the lowest free port. One gets it and the others lose it. On the retry the others all found the same next free port and collided again, so after three tries a project could report that its sidecar did not start.

The desktop test for TASK-0784 showed it: it failed now and then with "3 !== 2" or "sidecar exited before becoming healthy, on 3 ports".

## Definition of Done

- [x] A retry looks for a free port from a random place in the range on. The first try still takes the lowest free port.
- [x] The test accepts a third child, because another process on the computer can take the second port too. It still fails when the lost port is not retried.

## Evidence

Three copies of `desktop/tests/shell-secret.test.mjs` at the same time, on 2026-12-29: 6 of 12 runs failed before the change, once with a sidecar that never started, and 0 of 24 after it.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> How should I commit the two small fixes?
> → Accept — option 1: Commit the FEAT-0188 planning notes first, then these two fixes, all in the main repo (proposed)

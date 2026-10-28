---
type: "[[task]]"
id: TASK-0741
aliases: ["TASK-0741"]
title: "A card whose workers come from an old reading has an open grey dot, and one missed read changes nothing"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"There is this 'seen ...' line under the session which seems to disappear and appear at times, this is a little distracting, what is it supposed to communicate, do we need it?\""
  - "Edwin, 2026-10-28, agreeing to remove the line and to wait for two missed reads: \"yes please, feel free to use the dot to indicate this, maybe we could use an 'open' not filled in grey dot for this?\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0729-Unopened-Projects-Show-CI-And-Their-Running-Session-From-Start-Up]]", "[[TASK-0740-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot]]"]
tests: []
---

# An old reading is an open grey dot, and one missed read changes nothing

A project card's workers can come from the last time the cockpit read the project, when no sidecar is running for it now (TASK-0729). Until now the card then said "seen 25 min ago" on a line under its workers. Edwin found the line distracting, because it came and went.

It came and went for two reasons. A project not opened since the cockpit started shows its saved reading, with the line, until it is opened. And a project whose sidecar is running showed the line for 15 s whenever one read missed the 1.5 s timeout, until the next read 15 s later.

The line goes. The dot before the project's name says it instead: an open grey ring, not filled, when the workers come from an old reading. Hovering the dot says when it was read. A filled grey dot still means no active session (TASK-0740), and a live session keeps its colour.

A project whose sidecar is running is marked as not read only after two missed reads in a row. One slow read leaves the card as it was.

## Definition of Done

- [x] The "seen" line is gone from the card. *Evidence:* `buildAttentionRow` no longer draws `ws-card-seen`, and its rule is gone from `renderer.css`.
- [x] A card whose workers come from an old reading, with no live session state, has an open grey ring for a dot, and its hover says when it was read; a live session's colour wins. *Evidence:* `buildAttentionRow` adds `is-kept` to the dot when `h.seen` is set, the session state is not live and the card is not waiting for you, with "Read 25 min ago, when this project last had a sidecar…" as its title; `.ws-attention-dot.is-kept` is a 1.5 px `--text-faint` ring.
- [x] A running sidecar's facts stay live after one missed read and go to the saved reading after the second; a project with no sidecar goes at once. *Evidence:* `holdsLive` and `MISSES_BEFORE_NOT_LIVE = 2` in `project-facts.ts`; `refreshProjectFacts` counts each sidecar's missed reads in `missedReads` and skips a project `holdsLive` holds. A project with no sidecar URL is never held.
- [x] Drawn in the live harness at the panel's real width. *Evidence:* five projects at 239 px: your-sudoku's old reading has the open ring, your-trainer is amber, project-os-dev filled grey; no card has a seen line.
- [x] Tests cover the ring, the missing line and the two missed reads; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `project-cards.test.mjs` "workers from an old reading give an open grey ring"; `project-health.test.mjs` "a running sidecar's facts stay live after one missed read". 9 mutations each fail a test. Desktop 355 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261028-An-Old-Reading-Is-An-Open-Grey-Dot-And-One-Missed-Read-Changes-Nothing]].

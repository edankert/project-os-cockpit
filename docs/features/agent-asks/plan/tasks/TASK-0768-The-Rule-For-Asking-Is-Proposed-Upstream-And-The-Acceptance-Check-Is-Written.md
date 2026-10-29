---
type: "[[task]]"
id: TASK-0768
aliases: ["TASK-0768"]
title: "The rule for when an agent asks is proposed to project-os, and FEAT-0173's acceptance check is written"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'The rule goes upstream'"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "S"
due: ""
depends: ["[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]"]
blocks: []
related: []
tests: []
---

# The rule for when an agent asks is proposed to project-os, and FEAT-0173's acceptance check is written

When an agent should ask Edwin, and how, belongs in `tools/instructions/COCKPIT.md`. That file is owned by the project-os template, so the rule is proposed there rather than edited here.

## Definition of Done
- [ ] A proposal for `tools/instructions/COCKPIT.md` is filed in `~/Dev/repos/project-os`, the way that repo takes proposals. It says: ask when the judgment is Edwin's under REQ-0026, or when two readings lead to different work; ask with `cockpit ask`, naming the note and quoting the passage; end the turn after asking unless `--wait` is used.
- [ ] A TST note under `docs/tests/acceptance/` walks FEAT-0173's six acceptance lines. Its ID is allocated by the main session.

## Files it touches
- In this repo: `docs/tests/acceptance/TST-####-*.md` (new) only. No code.
- Upstream: whatever `~/Dev/repos/project-os` uses for a proposal. That repo's own process applies.

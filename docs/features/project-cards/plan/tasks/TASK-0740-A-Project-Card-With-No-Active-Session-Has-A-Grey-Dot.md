---
type: "[[task]]"
id: TASK-0740
aliases: ["TASK-0740"]
title: "A project card with no active session has a grey dot, as its rail icon does"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"Can we have a session status dot on the other cards as well, they look a little strange like they don't have an anchor now? If a session is not active then use the grey colour as used for the icons ...\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0737-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page]]", "[[TASK-0739-A-Permission-Prompt-Sits-In-Its-Project-Card-Under-Its-Worker]]"]
tests: []
---

# A project card with no active session has a grey dot

Every project card now has a dot before its name. A card whose project has no active session used to have an empty space there (TASK-0737), so its name started with nothing beside it. Edwin found those cards looked unanchored next to the ones with a coloured dot.

The dot is grey when no session is active. It uses the same grey as the dot on a project's icon in the rail (`--text-faint`), which is also grey for a session that is idle. A live session keeps its colour: blue while it works, amber while it waits, red when it needs you, green when it has finished.

## Definition of Done

- [x] A card with no active session has a grey dot, the rail icon's grey; a live session's colours are unchanged. *Evidence:* `.ws-attention-dot` in `renderer.css` has `background: var(--text-faint)`, the rail's `.ws-square .ws-dot` grey, in place of `transparent`; the `agent-*` rules are unchanged.
- [x] Drawn in the live harness at the panel's real width. *Evidence:* five projects at 239 px: your-sudoku and project-os-dev grey, project-os-cockpit blue, your-trainer amber.
- [x] A test holds the grey and the live colours; a mutation fails it. The register has a dated line, and a change note is written. *Evidence:* `project-cards.test.mjs`, "a card with no active session has the rail icon's grey dot"; 3 mutations each fail it. Desktop 354 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261028-A-Project-Card-With-No-Active-Session-Has-A-Grey-Dot]].

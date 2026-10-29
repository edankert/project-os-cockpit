---
type: "[[task]]"
id: TASK-0777
aliases: ["TASK-0777"]
title: "A widget card frames the agent's page in the bar with the viewer's sandbox"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D8 (Edwin agreed) and round 3 scenario 7"]
parent: "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
effort: "M"
due: ""
depends: ["[[TASK-0776-An-ADR-Says-What-A-Framed-Widget-May-Send-To-The-Cockpit]]", "[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]", "[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]"]
blocks: ["[[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It]]"]
related: ["[[ADR-0042-What-May-Be-Framed]]"]
tests: []
---

# A widget card frames the agent's page in the bar with the viewer's sandbox

`cockpit ask --widget <file>` files a card whose body is a small HTML page from the project's `docs/`. The bar frames it with the sandbox the ADR names, and the card's note is open above it.

## Definition of Done
- [ ] `cockpit ask --widget docs/…/file.html` files a `widget` card. A path outside the project's `docs/` is refused.
- [ ] The bar frames the page with the sandbox TASK-0776's ADR names. The card's note is open above as context.
- [ ] A widget that tries to post to the sidecar, change a note, or read the cockpit's page fails, and the bar still works.
- [ ] Python and node tests cover each line.

## Files it touches
- `src/project_os_cockpit/cli.py`: `--widget` on `cockpit ask`, after TASK-0763 adds the command.
- `src/project_os_cockpit/card_widget.py` (new), registered through TASK-0761's table.
- `desktop/src/renderer/bar-widget.ts` (new), `desktop/src/renderer/index.html` (one script tag), `desktop/src/renderer/renderer.css`.
- `tests/test_card_widget.py` (new), `desktop/tests/bar-widget.test.mjs` (new).

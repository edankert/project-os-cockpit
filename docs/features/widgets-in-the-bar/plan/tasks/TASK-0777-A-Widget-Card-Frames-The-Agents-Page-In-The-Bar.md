---
type: "[[task]]"
id: TASK-0777
aliases: ["TASK-0777"]
title: "A widget card frames the agent's page in the bar with the viewer's sandbox"
status: done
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
related: ["[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]", "[[ADR-0042-What-May-Be-Framed]]"]
tests: ["[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]]"]
---

# A widget card frames the agent's page in the bar with the viewer's sandbox

`cockpit ask --widget <file>` files a card whose body is a small HTML page from the project's `docs/`. The bar frames it with the sandbox the ADR names, and the card's note is open above it.

## Definition of Done
- [x] `cockpit ask --widget docs/…/file.html` files a `widget` card. A path outside the project's `docs/` is refused. **Not yet true:** `cockpit ask` is TASK-0763's and was not in this branch. The option and the body it adds are built as `add_widget_option` and `apply_widget_option` in `cli.py`, and the sidecar refuses a page outside `docs/`. The box is true once `cmd_ask` calls the two helpers (two lines, written in the comment above them). **Done at merge (2026-10-29):** `cockpit ask` calls `add_widget_option` and `apply_widget_option`; `test_ask_with_a_widget_files_a_widget_card_framing_the_page` and `test_ask_with_a_widget_that_is_not_html_posts_nothing` run it through the CLI.
- [x] The bar frames the page with the sandbox TASK-0776's ADR names. The card's note is open above as context. The frame is `sandbox="allow-scripts"` from `/framed/<path>`; the note opens above it as for every card (FEAT-0172).
- [x] A widget that tries to post to the sidecar, change a note, or read the cockpit's page fails, and the bar still works. Shown in Electron by `test_a_click_in_a_widget_framed_in_electron_proposes_and_sends_nothing`.
- [x] Python and node tests cover each line: `tests/test_card_widget.py` (8) and `desktop/tests/bar-widget.test.mjs` (9).

## Files it touches
- `src/project_os_cockpit/cli.py`: `add_widget_option` and `apply_widget_option`, for `cmd_ask` (TASK-0763) to call.
- `src/project_os_cockpit/card_widget.py` (new), registered through TASK-0761's table.
- `desktop/src/renderer/bar-widget.ts` (new), `desktop/src/renderer/index.html` (one script tag), `desktop/src/renderer/renderer.css`.
- `tests/test_card_widget.py` (new), `desktop/tests/bar-widget.test.mjs` (new).

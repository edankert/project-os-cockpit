---
type: "[[change]]"
id: CHG-20261029-S-A-Widget-In-The-Bar-No-Longer-Reloads-When-A-Note-Changes-And-A-Sends-It
title: "A widget in the bar no longer reloads when a note changes, and the a key sends its proposal"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0790-The-Reviews-Findings-On-The-Widget-In-The-Bar-Are-Fixed]]"]
commit: "24dd09a"
pr: ""
impacts: ["desktop/src/renderer/bar-widget.ts", "desktop/src/renderer/renderer.ts", "tests/test_card_widget.py"]
platforms: []
issues: []
features: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: []
---

# A widget in the bar no longer reloads when a note changes, and the a key sends its proposal

**What Edwin sees.** An agent's widget in the bar stays as it is while notes change around it. Before, any note change redrew the bar, the widget flashed and lost whatever it held, and only the proposal beside Send survived. Pressing `a` now sends a proposal that has settled, the same as clicking Send. Before, it did nothing.

**What changed.**
- `barWidgetPaint` in `bar-widget.ts` keeps the widget's frame when the bar is repainted for the same card and the same page, and redraws only what surrounds it. A different card or page still gets a new frame.
- The widget's `a` key calls the renderer's `barAnswer('accept')`. With no proposal, or in the half second after it changes, it does nothing.
- The docstring of the Electron test in `tests/test_card_widget.py` says which check stops which write probe: the `Content-Type` check stops the `text/plain` ones, and `tests/test_write_origin.py` is the proof of the `Origin` check.
- `barOnMessage` has a comment saying its prompt check is redundant and its `draftFor` check is the one that matters; a node test now fails without it.

**Capability register.** Two lines to add to `docs/reference/cockpit-capability-register.md`, not edited here:
- Widget card: pressing `a` on a settled proposal sends it, as Send does.
- Widget card: the frame is not reloaded when the bar repaints for the same card.

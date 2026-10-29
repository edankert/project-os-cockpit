---
type: "[[change]]"
id: CHG-20261029-A-Notes-Link-To-An-HTML-Page-Opens-It-In-The-Viewer
title: "A note's link to an HTML page opens it in the viewer, and a design's banner opens the page its note names now"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0751-A-Notes-Link-To-A-Page-Opens-It-And-A-Designs-Banner-Names-Its-Current-Page]]"]
commit: "2aac08c"
pr: ""
impacts: ["desktop/src/renderer/link-target.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/index.html"]
platforms: []
issues: []
features: ["[[FEAT-0148-One-HTML-Viewer]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# A note's link to an HTML page opens it in the viewer

## Summary

Clicking a link in a note to an HTML page beside it now opens the page framed in the centre pane. Before, nothing useful happened: Edwin could not open DES-0018's round 2 page on 2026-10-29.

Three things were wrong, all in the shell. The sidecar served the page and reported it as the note's page.

1. **A relative link resolved against `docs/`, not the note's folder.** `[round 2's page](DES-0018-round-2-solution-types.html)` in `docs/designs/` pointed at `docs/DES-0018-round-2-solution-types.html`, which does not exist. It now resolves against the note's own folder, as Obsidian and GitHub resolve it. Of this repo's relative links, 26 resolved only from the note's folder, none only from `docs/`, and 46 either way, so no working link changes target.
2. **A link to an HTML file was sent to the Markdown renderer.** It now opens in the viewer (`~view/…`).
3. **The design banner's "Open the page" used a register fetched once per project.** A design whose `asset:` changed after the first fetch, as DES-0018's did for round 2, kept opening the old page. A design note now asks for the register each time it opens.

The link rules moved out of `renderer.ts` into `desktop/src/renderer/link-target.ts`, a plain script like `context-pane.ts`, so they can be tested on their own.

## Risk scan

None applies. No dependency, setting, path or long-running step is added. The extra register request is one small read when a design note opens.

## Verification

- `desktop/tests/link-target.test.mjs`, 6 tests: relative links resolve against the note's folder; absolute links, virtual pages and no page resolve against `docs/`; fragments and other hosts are classified as before; an HTML file routes to the viewer and nothing else does; the renderer loads the module first and its click handler uses both rules; a design note fetches the register every time.
- 6 mutations, one per rule and one for the script tag, each fail a test.
- Desktop 370 passed; typecheck clean; the 187 Python tests that read the renderer passed.
- In the live harness against a sidecar of current code: on DES-0018, the round 2 link, the banner's "Open the page" and the round 1 link each opened the right page framed in the viewer.

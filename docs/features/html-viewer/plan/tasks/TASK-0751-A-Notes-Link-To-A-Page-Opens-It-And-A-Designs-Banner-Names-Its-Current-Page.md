---
type: "[[task]]"
id: TASK-0751
aliases: ["TASK-0751"]
title: "A note's link to an HTML page beside it opens the page in the viewer, and a design's banner opens the page its note names now"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Edwin 2026-10-29, after DES-0018 round 2 was committed: 'I don't seem to be able to open the new page.'"]
parent: "[[FEAT-0148-One-HTML-Viewer]]"
effort: S
depends: []
blocks: []
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[TASK-0613-A-Generic-HTML-Viewer]]"]
tests: ["[[TST-0087-An-HTML-Page-Opens-In-The-Viewer]]"]
tags: [task, render, viewer]
---

# A note's link to a page opens it, and a design's banner names its current page

## Definition of Done

- [x] A relative link in a note, such as `[round 2's page](DES-0018-round-2-solution-types.html)` in `docs/designs/`, resolves against the note's own folder, as it does in Obsidian and on GitHub. Today it resolves against `docs/`, so it names a file that does not exist.
- [x] A link to an `.html` file under `docs/` opens it in the viewer (`~view/…`), framed. Today it is sent to the Markdown renderer, which has no page for it.
- [x] Opening a design note fetches the design register again, so its banner opens the page the note names now. Today the register is fetched once per project, so a design whose `asset:` changed, or a design written after the first fetch, shows the old page or no banner.
- [x] A test fails when any of the three breaks.

## Steps

- [x] Move the link classification out of `renderer.ts` into a small module that resolves against the open note's folder and sends `.html` to the viewer.
- [x] Fetch the register on every design note.
- [x] Node tests over the built module and the built renderer.

## Notes

Found when DES-0018's round 2 page could not be opened. The sidecar served it (`/framed/designs/DES-0018-round-2-solution-types.html` answered 200) and reported it as the note's page (`/api/cockpit/designs`), so both defects are in the shell. FEAT-0148's goal says the viewer frames "any HTML page a note references"; a link in the note's body is the plainest way to reference one, and it never worked.

## Outcome (2026-10-29)

Done ([[CHG-20261029-A-Notes-Link-To-An-HTML-Page-Opens-It-In-The-Viewer]]). The link rules live in `desktop/src/renderer/link-target.ts`; `desktop/tests/link-target.test.mjs` has 6 tests, and 6 mutations each fail one. In the live harness, DES-0018's round 2 link, its banner and its round 1 link each opened the right page in the viewer.

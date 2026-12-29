---
type: "[[task]]"
id: TASK-0843
aliases: ["TASK-0843"]
title: "A navigator entry and a note's link both open the declared local tool page in the centre pane"
status: backlog
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
parent: "[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"
effort: "S"
due: ""
depends: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]", "[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else]]"]
blocks: []
related: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]"]
tests: []
---

# A navigator entry and a note's link both open the declared local tool page in the centre pane

A project's declared page is one click away in the navigator, and a note's link to it opens the same view instead of the browser. This follows [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page|ADR-0047]] choice 3a; with 3b or 3c, only the matching half is built.

## Definition of Done

- [ ] **Navigator entry.** When the open project declares a page, the navigator shows an entry with the page's name. Choosing it opens the view from TASK-0841. A project without one shows no entry.
- [ ] **Link routing.** A link in a note whose origin is a declared page's origin (scheme, host and port) opens the view at that URL, path included, instead of the browser. `desktop/src/renderer/link-target.ts` gets a kind for it; the click handler in `renderer.ts` routes it.
- [ ] **Everything else is unchanged.** A link to a local address no project declared, or to another host, still opens in the browser.
- [ ] **Which project.** A link is matched against the declarations of the project whose note holds the link.
- [ ] **Tests.** Desktop tests for the new link kind (declared origin, undeclared local port, other host, same port on `localhost` versus `127.0.0.1`) and for the navigator entry appearing and not appearing.
- [ ] The desktop suite passes.

## Steps

- [ ] Read `link-target.ts` and the docView click handler in `renderer.ts` that calls `cockpitApi.app.openExternal`.
- [ ] Read how the navigator builds its entries.
- [ ] Write both halves and their tests.

## Notes

`127.0.0.1` and `localhost` are different origins to a browser. A link is routed only when it uses the same host the project declared; otherwise it goes to the browser, as today.
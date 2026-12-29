---
type: "[[adr]]"
id: ADR-0047
aliases: ["ADR-0047"]
title: "How the cockpit frames a project's own local tool page: who declares it, which sandbox it gets, where it appears, and what shows when it does not answer"
status: proposed
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source:
  - "Edwin, 2026-12-08, answering card 82378e177e87 about system-console FEAT-0003 ('Should the system console page show inside the cockpit window, instead of opening in the browser next to it?'): 'Yes, plan it in the cockpit (Recommended): I write a feature in the project-os-cockpit repo: the cockpit frames the console page of this project in its centre pane. It needs a rebuild and a restart of the cockpit before you see it.'"
  - "[[system-console#FEAT-0003-A-Console-Shows-The-State-And-Starts-Jobs]]"
  - "desktop/src/renderer/index.html line 5 (the shell's frame-src already allows http://127.0.0.1:* and http://localhost:*)"
  - "src/project_os_cockpit/server.py _require_own_origin (a POST is refused unless its Origin equals its Host, port included)"
  - "desktop/src/main.ts createWindow (preload, contextIsolation, no nodeIntegrationInSubFrames, setWindowOpenHandler allows 127.0.0.1 windows)"
decision: "Proposed, not decided. Recommended: a project lists its local tool pages under project.local_pages in its own SNAPSHOT.yaml; the cockpit frames only an address on that list, with sandbox allow-scripts allow-same-origin allow-modals and no other flag, locked by the main process to the declared origin, never on a sidecar's port and never with the shell's preload; the page gets a navigator entry and a note's link to it opens there too; before framing, the shell asks the address and, when nothing answers, shows a plain panel naming the address, the project's start hint, Retry and Open in browser."
context: "Edwin wants the system console (system-console FEAT-0003, http://127.0.0.1:8790/) inside the cockpit window instead of in the browser. The console's script needs its own origin: it fetches its own API with a token header and uses localStorage and window.confirm(). The cockpit's only frame today, the viewer of pages under docs/ (ADR-0042), gives a page an opaque origin on purpose, so the console cannot run there."
alternatives:
  - "Declaration: a small file such as .project-os/local-pages.json, or frontmatter on a reference note, instead of SNAPSHOT.yaml"
  - "Sandbox: no sandbox attribute at all, or a separate Electron view (WebContentsView) with its own session instead of an iframe"
  - "Placement: link routing only, or a navigator entry only"
  - "Not answering: let the frame show Chromium's own error page, or hide the navigator entry while nothing answers"
consequences:
  - "A second kind of frame exists beside ADR-0042's viewer. The viewer, the /framed/ route, its Content-Security-Policy and the bar's widget frame (ADR-0046) are unchanged and keep their opaque origin."
  - "tests/test_framing.py stops refusing allow-same-origin everywhere. It refuses it everywhere except the one local-tool-page frame, and asserts that frame's exact flags and its origin lock. Changing that test is a security change and is reviewed as one (ADR-0042, Consequences)."
  - "A project's SNAPSHOT.yaml gains an optional key the template does not know yet. project-os should document it in SNAPSHOT.md; until then sync-snapshot.py must be shown to keep it."
  - "Anything that can commit to a project can declare a local address for the cockpit to frame. The address is limited to 127.0.0.1 or localhost on a port no sidecar uses, so a declaration cannot reach the network or a sidecar."
supersedes: ""
superseded: ""
amends: "[[ADR-0042-What-May-Be-Framed]]"
related:
  - "[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]"
  - "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"
  - "[[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar]]"
  - "[[REQ-0064-One-Viewer-And-One-Rule-About-What-May-Be-Framed]]"
  - "[[system-console#FEAT-0003-A-Console-Shows-The-State-And-Starts-Jobs]]"
tags: [adr, security, render, shell]
---

# How the cockpit frames a project's own local tool page

## Context

Edwin asked for the system console to show inside the cockpit window instead of in the browser beside it. He answered card 82378e177e87 on 2026-12-08: *"Yes, plan it in the cockpit (Recommended): I write a feature in the project-os-cockpit repo: the cockpit frames the console page of this project in its centre pane. It needs a rebuild and a restart of the cockpit before you see it."*

A **local tool page** here means a web page that a project's own program serves on this Mac, on 127.0.0.1 or localhost. The system console is the first one: `bin/system console` serves it on http://127.0.0.1:8790/ ([[system-console#FEAT-0003-A-Console-Shows-The-State-And-Starts-Jobs]]). The feature is generic, so any project may have one.

Four facts about the console decide what the frame must allow.

- Its script fetches its own API (`/state`, `/log`, `POST /run`, `POST /command`) with a token in an `X-Token` header. The page sends no CORS headers on purpose, so no other website can read the token.
- It calls `window.confirm()` before a real install, and it saves choices in `localStorage`.
- It refuses a request whose `Host` header is not `127.0.0.1:<port>` or `localhost:<port>`.
- It normally runs, because macOS starts it at login (LaunchAgent `local.system-console`). It can still be stopped, or started on another port with `--port`.

The cockpit has one kind of frame today: the viewer for HTML pages under a project's `docs/` (FEAT-0148, [[ADR-0042-What-May-Be-Framed]]). It frames `/framed/<path>` with `sandbox="allow-scripts"`, and the sidecar serves that route with `connect-src 'self'; sandbox allow-scripts`. Without `allow-same-origin` a framed page gets an opaque origin (an origin that equals nothing, written `null`). ADR-0042 and [[RISK-0008-The-Sandbox-Is-The-Only-Boundary]] say this missing flag is the whole boundary between a framed page and the cockpit, and `tests/test_framing.py` fails if the flag appears anywhere in the renderer.

In such a frame the console breaks. Its fetches leave with `Origin: null`, so they become cross-origin and the console's missing CORS headers block the replies. `localStorage` throws. So the console cannot run in the existing viewer, and this decision does not change the viewer.

What the shell allows today. The shell window's own Content-Security-Policy (`desktop/src/renderer/index.html`, line 5) already lists `frame-src 'self' http://127.0.0.1:* http://localhost:*`, so the window may frame a local address; nothing does yet. A link in a note to another host and port is classed `external` (`desktop/src/renderer/link-target.ts`) and opens in the browser through `cockpitApi.app.openExternal`. The shell window loads from `file://` and has a preload script; Electron runs that script in the main frame only, because `nodeIntegrationInSubFrames` is not set. The window-open handler in `desktop/src/main.ts` allows a new window for any 127.0.0.1 or localhost address, and such a window inherits the preload. A sidecar accepts a POST only when its `Origin` equals its `Host`, port included (`_require_own_origin`), so a page on port 8790 cannot write to a sidecar on port 8765.

## Options

The first choice is how a project says which local page the cockpit may frame. The cockpit must not frame a local address just because a note links to it.

1. **A list in the project's `SNAPSHOT.yaml`.** An optional `project.local_pages` list, each entry with `name`, `url` and `start` (one line telling a person how to start the program). The sidecar already reads this file, there is one per project, and every change to it is a reviewed commit. Cost: the key is not in the project-os template yet, so project-os should document it in `SNAPSHOT.md`, and `sync-snapshot.py` must be shown to keep a key it does not know.
2. **A small file of its own, such as `.project-os/local-pages.json`.** Nothing else reads it, so no template rule can disturb it. Cost: a new file and a new folder in every project that uses it, outside `docs/` and outside the record the validator reads, so a wrong address is found only when someone opens it.
3. **Frontmatter on a reference note,** for example `serves: http://127.0.0.1:8790/` on the note that describes the console. The address sits beside the prose about it. Cost: any note can carry it, including one an agent wrote a minute ago, so "the project declared it" becomes "some note says so"; two notes can disagree; and the cockpit has to scan every note to answer one question.

## Decision

**Proposed: option 1 for the declaration, and the recommended answer in each of the three choices below.** Edwin decides; nothing in [[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]] is built before he does.

### The declaration (option 1)

```yaml
project:
  local_pages:
    - name: "System console"
      url: "http://127.0.0.1:8790/"
      start: "bin/system console (macOS starts it at login: LaunchAgent local.system-console)"
```

The sidecar refuses an entry, and says why in its log and in the cockpit, when:

- the scheme is not `http`;
- the host is not `127.0.0.1` or `localhost`;
- the port is missing, or is the port of any sidecar the shell runs (the shell knows them all);
- the name is empty, or two entries have the same name.

A project may list up to five pages. Only the address on the list is framed. Its origin (scheme, host and port together) is what the frame is locked to.

### Choice 2: the frame's sandbox and origin rules

- **a. Recommended: `sandbox="allow-scripts allow-same-origin allow-modals"` and no other flag, plus three guards.** `allow-scripts` lets the page run. `allow-same-origin` lets it keep its own origin, here `http://127.0.0.1:8790`, so its fetches to its own API stay same-origin and `localStorage` works. `allow-modals` lets `confirm()` show. Left out on purpose: `allow-popups` (a new window would inherit the shell's preload through the window-open handler), `allow-top-navigation` (the page could replace the cockpit), `allow-forms` and `allow-downloads` (the console does not need them; a later page that does asks for them in a new decision). The three guards:
  1. **The origin lock.** The main process refuses any navigation of that frame to an origin other than the declared one (`will-frame-navigate`), so the page cannot send its own frame to a sidecar's address, where `allow-same-origin` would give it the sidecar's origin.
  2. **No sidecar port.** The declaration check above refuses a sidecar's port, so the declared origin itself can never be a sidecar's.
  3. **No preload.** `nodeIntegrationInSubFrames` stays unset, and a test asserts that `cockpitApi` does not exist inside the frame.

  Why `allow-same-origin` is safe here and not in the viewer: the flag gives a page **its own** origin, never the parent's. The shell window is `file://` and each sidecar has its own port, so a page on port 8790 gets neither. In the viewer the framed page comes from a sidecar, so the flag would hand it that sidecar's origin; that is what ADR-0042 forbids, and it stays forbidden.
- **b. No sandbox attribute.** The page behaves as in a browser tab. Simplest, but it may open windows (which get the preload) and navigate the cockpit itself. Rejected.
- **c. A separate Electron view (WebContentsView) with its own session, laid over the centre pane.** Strongest isolation: its own process, its own storage, no preload by construction. Cost: the shell has to keep the view's position and size in step with the centre pane on every resize, scroll and pane change, and the view sits above the cockpit's own popovers. Kept as the fallback if a test shows the iframe cannot be held to the declared origin.

### Choice 3: where the page appears

- **a. Recommended: both a navigator entry and link routing.** When the open project declares a page, the navigator shows an entry with the page's name, and choosing it shows the page in the centre pane. A link in a note to the declared address, path included or not, opens the same view instead of the browser. A link to any other local address still opens in the browser, as today.
- **b. Link routing only.** Smaller, but the page can only be reached from a note that happens to link it.
- **c. A navigator entry only.** The page is always one click away, but a note's link to it still opens the browser, which is the behaviour Edwin asked to change.

### Choice 4: what shows when the page does not answer

- **a. Recommended: the shell asks first, and says plainly what it found.** Before framing, the main process sends one GET to the declared address with a two-second timeout, with the `Host` header the console accepts. When nothing answers, the centre pane shows a panel instead of the frame: "System console does not answer at http://127.0.0.1:8790/." Under it the project's `start` line, a **Retry** button and an **Open in browser** button. The panel names the declared address, so a console started on another port is visible as a mismatch. Retry asks again and frames the page when it answers.
- **b. Frame it anyway and let Chromium show its own error page.** Nothing to build, but the error page says "refused to connect" and nothing about how to start the program.
- **c. Hide the navigator entry while nothing answers.** The entry then appears and disappears with the program, and a stopped console looks like a missing feature.

## Alternatives

The rejected options of each choice are listed under Options and under each choice above, with their costs.

## Consequences

- **A second kind of frame exists.** The viewer of pages under `docs/`, the `/framed/` route with its `connect-src 'self'; sandbox allow-scripts` header, and the bar's widget frame ([[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]) do not change. They keep their opaque origin.
- **This amends ADR-0042, which said what may be framed.** ADR-0042 stays true for pages under `docs/`. This decision adds one more thing that may be framed: an address a project declared, under the rules above. [[REQ-0064-One-Viewer-And-One-Rule-About-What-May-Be-Framed]] says the viewer frames "nothing outside" `docs/`; the local-tool-page frame is a different surface, so REQ-0064's scope needs one sentence saying it governs the viewer only. That edit is Edwin's to approve with this decision.
- **`tests/test_framing.py` changes.** It refuses `allow-same-origin` everywhere except the local-tool-page frame, and asserts that frame's exact three flags and the origin lock. ADR-0042 says any change to a frame's sandbox is a security change and is reviewed as one; the feature's independent review covers it. [[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar]] records the new boundary.
- **A message from the local page to the cockpit window is ignored.** ADR-0046 accepts a proposal only from the bar's current widget frame, so a local page cannot fill the bar's Send button.
- **The template gains an optional key.** project-os documents `project.local_pages` in `SNAPSHOT.md`; that is a follow-up in project-os, not a blocker here, provided `sync-snapshot.py` keeps the key.
- **system-console adds its own entry** to its `SNAPSHOT.yaml`, as a task in that repository, once this decision is taken.

## Acceptance

- [ ] **Declaration:** option 1, 2 or 3 chosen.
- [ ] **Sandbox and origin rules:** 2a, 2b or 2c chosen.
- [ ] **Where it appears:** 3a, 3b or 3c chosen.
- [ ] **When it does not answer:** 4a, 4b or 4c chosen.

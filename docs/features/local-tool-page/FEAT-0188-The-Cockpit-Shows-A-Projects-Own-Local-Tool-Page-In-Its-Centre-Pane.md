---
type: "[[feature]]"
id: FEAT-0188
aliases: ["FEAT-0188"]
title: "The cockpit shows a project's own local tool page in its centre pane, instead of opening it in the browser"
status: planned
phase: "[[PHASE-005-Desktop-Shell]]"
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source:
  - "Edwin, 2026-12-08, answering card 82378e177e87 about system-console FEAT-0003 ('Should the system console page show inside the cockpit window, instead of opening in the browser next to it?'): 'Yes, plan it in the cockpit (Recommended): I write a feature in the project-os-cockpit repo: the cockpit frames the console page of this project in its centre pane. It needs a rebuild and a restart of the cockpit before you see it.'"
  - "[[system-console#FEAT-0003-A-Console-Shows-The-State-And-Starts-Jobs]]"
goal: "A project can name a web page its own program serves on this Mac, such as system-console's console on http://127.0.0.1:8790/. The cockpit then shows that page in its centre pane, working as it does in the browser, and says plainly when the page does not answer. A local address no project named still opens in the browser."
requirements: []
tasks:
  - "[[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It]]"
  - "[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else]]"
  - "[[TASK-0842-The-Centre-Pane-Says-So-When-A-Local-Tool-Page-Does-Not-Answer]]"
  - "[[TASK-0843-A-Link-Or-A-Navigator-Entry-Opens-The-Local-Tool-Page-In-The-Centre-Pane]]"
  - "[[TASK-0844-The-Register-Row-And-Change-Note-For-The-Local-Tool-Page]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]"
  - "[[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar]]"
  - "[[TST-0124-The-System-Console-Opens-Inside-The-Cockpit-And-Says-So-When-It-Is-Stopped]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]"
  - "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"
  - "[[REQ-0064-One-Viewer-And-One-Rule-About-What-May-Be-Framed]]"
  - "[[FEAT-0148-One-HTML-Viewer]]"
---

# The cockpit shows a project's own local tool page in its centre pane

## Goal

A project can name a web page that its own program serves on this Mac. The cockpit shows that page in its centre pane instead of opening the browser, and the page works there as it does in a browser tab. When the page does not answer, the centre pane says so and says how the project starts it.

A **local tool page** means a web page a project's own program serves on 127.0.0.1 or localhost. The first one is the system console of the system-console repository ([[system-console#FEAT-0003-A-Console-Shows-The-State-And-Starts-Jobs]]), served by `bin/system console` on http://127.0.0.1:8790/. Nothing in this feature names system-console; it reads what each project declares.

## As requested

> [!quote] As requested
> Edwin, 2026-12-08, answering card 82378e177e87 about system-console FEAT-0003. The question: "Should the system console page show inside the cockpit window, instead of opening in the browser next to it?" His answer: "Yes, plan it in the cockpit (Recommended): I write a feature in the project-os-cockpit repo: the cockpit frames the console page of this project in its centre pane. It needs a rebuild and a restart of the cockpit before you see it."

## Why it cannot use the existing viewer

The cockpit already frames HTML pages, but only pages under a project's `docs/`, and only with an opaque origin (an origin that equals nothing). That is [[ADR-0042-What-May-Be-Framed]] and [[RISK-0008-The-Sandbox-Is-The-Only-Boundary]], and it stays as it is. The console needs its own origin: its script fetches its own API with a token header, saves choices in `localStorage`, and asks `confirm()` before a real install. In the existing viewer all three fail. So this feature adds a second, separate kind of frame with its own rules, which [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]] proposes.

## Design

The design is [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]], status `proposed`. Edwin decides four choices there. The plan below assumes the recommended answer to each; a different answer changes the task it names.

1. **Declaration** (TASK-0840): a `project.local_pages` list in the project's own `SNAPSHOT.yaml`, each entry with `name`, `url` and `start`. Only 127.0.0.1 or localhost, an explicit port, and never a sidecar's port.
2. **The frame** (TASK-0841): `sandbox="allow-scripts allow-same-origin allow-modals"` and nothing else; the main process keeps the frame on the declared origin; the shell's preload never runs inside it.
3. **Where it appears** (TASK-0843): a navigator entry with the page's name, and a note's link to the declared address opens the same view.
4. **When it does not answer** (TASK-0842): the shell asks the address first and, when nothing answers, shows the address, the project's `start` line, Retry and Open in browser.

## Scope

In scope:

- Reading and checking each project's declaration in the sidecar, and handing it to the shell.
- The new frame in the centre pane, its sandbox, its origin lock and the tests that hold them.
- The panel shown when the page does not answer.
- The navigator entry and the link routing.
- The capability register row and the change note.

Not in scope:

- The viewer of pages under `docs/`, the `/framed/` route, its sandbox and its Content-Security-Policy. None of them changes.
- Any change to the system console itself. system-console adds its `local_pages` entry in its own repository, under its own task, once ADR-0047 is decided.
- Documenting `project.local_pages` in the project-os template's `SNAPSHOT.md`. That is a follow-up in project-os.
- Pages on another machine, on a non-loopback address, or over https.

## Acceptance

- [ ] With system-console declaring its console, the system-console workspace shows a navigator entry "System console", and choosing it shows the console in the centre pane. No browser window opens.
- [ ] Inside the centre pane the console works: its state loads, a real install asks for confirmation in a dialog, and a choice it saves is still there after the view is closed and opened again.
- [ ] A link in a note to http://127.0.0.1:8790/ opens the same view. A link to a local address no project declared still opens in the browser.
- [ ] With the console stopped, the centre pane says the page does not answer at http://127.0.0.1:8790/, shows the project's start line, and offers Retry and Open in browser. After the console is started again, Retry shows the page.
- [ ] A test fails if the local-tool-page frame's sandbox gains or loses a flag, if `allow-same-origin` appears on any other frame, or if a declared address on a sidecar's port is accepted.
- [ ] A test shows that the frame cannot be navigated to any origin other than the declared one, and that `cockpitApi` does not exist inside it.
- [ ] `docs/reference/cockpit-capability-register.md` has a row for the local tool page, added in the same commit as the change note.

## Verification

Nothing is built yet. The automated tests are named in [[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else|TASK-0841]] and [[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It|TASK-0840]]; Edwin's walk is [[TST-0124-The-System-Console-Opens-Inside-The-Cockpit-And-Says-So-When-It-Is-Stopped|TST-0124]].

## Impact analysis

Checked against [[ADR-0042-What-May-Be-Framed]], [[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]], [[RISK-0008-The-Sandbox-Is-The-Only-Boundary]], [[REQ-0064-One-Viewer-And-One-Rule-About-What-May-Be-Framed]] and [[FEAT-0148-One-HTML-Viewer]].

- **Conflict, Edwin's decision: REQ-0064 says the viewer frames "nothing outside" a workspace's `docs/`.** This feature frames a local address outside `docs/`, in a different frame. ADR-0047 proposes reading REQ-0064 as a rule about the viewer only and adding one sentence to its scope saying so. The other ways out are to supersede REQ-0064, or to drop this feature.
- **Conflict, Edwin's decision: `tests/test_framing.py` refuses `allow-same-origin` in every sandbox the renderer sets.** RISK-0008 closed on that test. This feature needs the flag on one frame, so the test must learn to tell the two frames apart. ADR-0042 says such a change is a security change and is reviewed as one; ADR-0047 is where Edwin accepts it.
- **No conflict with ADR-0046.** The bar takes a proposal only from its own widget frame, so a message from the local page is ignored.
- **No conflict with the sidecars' write guard.** A sidecar accepts a POST only when `Origin` equals `Host`, port included (`server.py`, `_require_own_origin`), so a page on port 8790 cannot write to a sidecar.
- **Phase:** PHASE-005 is the desktop shell's home and is reopened for this feature. No later phase is needed.

## Risk scan

Two triggers apply: a new configuration surface (`project.local_pages`) and a security exposure (a frame with scripts and its own origin inside the shell). Both are recorded in [[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar]]. No new external dependency, environment variable, long-running step or licence question.

## Open questions

1. ADR-0047's four choices are Edwin's. Each task names which choice it depends on.
2. Whether `localStorage` inside a frame of a `file://` window is kept between cockpit restarts. Chromium partitions storage of a frame by the top-level site; TASK-0841 measures it and the walk checks it.

## Links

- Decision: [[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]
- Risk: [[RISK-0023-A-Local-Tool-Page-Framed-With-Its-Own-Origin-Must-Never-Be-Steered-To-A-Sidecar]]
- Tasks: [[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It|TASK-0840]], [[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else|TASK-0841]], [[TASK-0842-The-Centre-Pane-Says-So-When-A-Local-Tool-Page-Does-Not-Answer|TASK-0842]], [[TASK-0843-A-Link-Or-A-Navigator-Entry-Opens-The-Local-Tool-Page-In-The-Centre-Pane|TASK-0843]], [[TASK-0844-The-Register-Row-And-Change-Note-For-The-Local-Tool-Page|TASK-0844]]
- Acceptance walk: [[TST-0124-The-System-Console-Opens-Inside-The-Cockpit-And-Says-So-When-It-Is-Stopped|TST-0124]]
- The page it shows first: [[system-console#FEAT-0003-A-Console-Shows-The-State-And-Starts-Jobs]]

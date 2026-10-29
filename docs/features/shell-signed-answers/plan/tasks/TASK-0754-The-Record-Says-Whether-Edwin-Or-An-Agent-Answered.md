---
type: "[[task]]"
id: TASK-0754
aliases: ["TASK-0754"]
title: "The record says whether Edwin or an agent answered, and a transition only Edwin may make needs the shell's secret"
status: backlog
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Who answered'"]
parent: "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
effort: "M"
due: ""
depends: []
blocks: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
related: ["[[REQ-0026-Only-Human-Owned-Transitions]]", "[[REQ-0028-Evidence-Names-Its-Witness]]", "[[TASK-0664-The-Sidecar-Requires-The-Shells-Secret-To-Answer-A-Prompt-Or-Deliver-One]]"]
tests: ["[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
---

# The record says whether Edwin or an agent answered

## Definition of Done
- [ ] A table of every loopback-guarded write route, each marked Edwin-only, agent-allowed or either, is in this note and Edwin has agreed it before any route starts refusing.
- [ ] The renderer's writes that answer for Edwin go through the shell's main process, which adds `X-Cockpit-Secret`; the renderer never holds the secret.
- [ ] The sidecar decides the actor from the secret: with it, Edwin's OS username; without it, an agent. An `actor:` or `reviewer:` field in the body no longer decides the name written.
- [ ] An Edwin-only write without the secret is refused with a message that names the reason, and writes nothing.
- [ ] The renderer no longer sends `actor: 'user:edwin'` or `reviewer: 'user:edwin'` (about ten places in `desktop/src/renderer/renderer.ts` on 2026-10-29).
- [ ] project-os-deck's `post()` is checked; if Deck writes an Edwin-only route, the gap is filed in project-os-deck before the refusal lands.
- [ ] Tests: one per class of route, each run with the change reverted to see it fail.

## Steps
- [ ] List the 43 `_require_loopback(` call sites in `src/project_os_cockpit/server.py` with the verb each records.
- [ ] Propose the class of each and show Edwin the table.
- [ ] Add an IPC channel in the shell's main process that forwards a renderer write with the secret; move the renderer's human-verb writes to it.
- [ ] Make the sidecar derive the actor from `_require_shell_secret`'s result rather than the body.
- [ ] Update REQ-0028's evidence if the witness field changes shape.

## Notes
The secret and its header exist since FEAT-0159 ([[TASK-0664-The-Sidecar-Requires-The-Shells-Secret-To-Answer-A-Prompt-Or-Deliver-One|TASK-0664]]): the shell makes one per sidecar and hands it over on the sidecar's standard input.

---
type: "[[task]]"
id: TASK-0754
aliases: ["TASK-0754"]
title: "The record says whether Edwin or an agent answered"
status: done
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
- [x] ~~A table of every loopback-guarded write route, each marked Edwin-only, agent-allowed or either, agreed by Edwin before any route starts refusing.~~ **Edwin, 2026-10-29: "Record who, refuse nothing."** No route refuses a write for lacking the secret, so no table of refusals is needed. Asked first with a list of "only you" routes, he read it as adding approvals for him; it would not have, since agents change status by editing notes, not through these routes.
- [x] The renderer's writes that answer for Edwin go through the shell's main process, which adds `X-Cockpit-Secret`; the renderer never holds the secret.
- [x] The sidecar decides the actor from the secret: with it, Edwin's OS username; without it, an agent. An `actor:` or `reviewer:` field in the body no longer decides the name written. ~~One exception, kept from FEAT-0159: a write carrying the secret may name a delegated principal (`agent:principal`).~~ Removed by [[TASK-0785-The-Reviews-Findings-Are-Fixed|TASK-0785]]: the exception let a signed body name anyone, and no caller holding the secret sends `agent:principal`.
- [x] ~~An Edwin-only write without the secret is refused.~~ Dropped by Edwin's answer above: nothing is refused; the write is recorded as an agent's.
- [x] The renderer no longer sends `actor: 'user:edwin'` or `reviewer: 'user:edwin'` (about ten places in `desktop/src/renderer/renderer.ts` on 2026-10-29).
- [x] project-os-deck's `post()` is checked. Deck sends the secret only for approvals, so its other verdicts are now recorded as an agent's. Filed as project-os-deck ISS-0093 (commit `bd890f4`), at Edwin's choice ("File it in Deck only").
- [x] Tests: `tests/test_who_answered.py` (6) and `desktop/tests/sidecar-write.test.mjs` (5). Three mutations of the rule each fail a test.

## Steps
- [x] List the 43 `_require_loopback(` call sites in `src/project_os_cockpit/server.py` with the verb each records.
- [x] Propose the class of each and show Edwin the table.
- [x] Add an IPC channel in the shell's main process that forwards a renderer write with the secret; move the renderer's human-verb writes to it.
- [x] Make the sidecar derive the actor from `_require_shell_secret`'s result rather than the body.
- [x] Update REQ-0028's evidence if the witness field changes shape.

## Notes
The secret and its header exist since FEAT-0159 ([[TASK-0664-The-Sidecar-Requires-The-Shells-Secret-To-Answer-A-Prompt-Or-Deliver-One|TASK-0664]]): the shell makes one per sidecar and hands it over on the sidecar's standard input.

## Result (2026-10-29)

- **The sidecar** (`src/project_os_cockpit/server.py`): `_who(claimed)` names every write. With the shell's secret it is `user:<OS username>`, whatever the write names (TASK-0785; until then it took the body's name). Without it, a claim to be a person or no claim is `agent`, and an agent's own label (`model:…`) is kept. It replaces the body's `actor`, `reviewer`, `by` and `runner` on all 20 routes that record one.
- **The shell** (`desktop/src/ipc/sidecar-write.ts`): an IPC channel, `sidecar:write`, takes a workspace, one `/api/` route and a body from the window's own page (never a frame), adds the secret and posts it. The window never sees the secret.
- **The window** (`renderer.ts`): `sidecarPost` sends every write through that channel, so `postJson` and five direct writes now carry the secret. Only the tab-state heartbeat posts directly; it names nobody. No page in the window sends a name. The 14 places that sent `user:edwin` were cleared here, and TASK-0785 cleared the six this missed: the release test's picture attach, and `loadDispatchActor()` on four acceptance-run writes and in the evidence text.
- **REQ-0028 is unchanged in shape.** The witness is still a name in the same field; it is now a name the sidecar can stand behind.
- **The acceptance evidence text** reads `accepted in cockpit run` since TASK-0785. It used to add a name from local storage; the tick line's own `(who, date)`, written by the sidecar, is the witness.
- Change note: [[CHG-20261029-C-The-Record-Says-Whether-Edwin-Or-An-Agent-Made-A-Write]].

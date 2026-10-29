---
type: "[[test]]"
id: TST-0107
aliases: ["TST-0107"]
title: "A project with a live Claude session has a sidecar after a restart, and its card answers its prompt"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "The left pane's Projects panel after a restart"
command: ""
last_verified: ""
covers: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
issues: []
tasks: ["[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"]
area: ""
after: []
tags: [test, acceptance, sidecar, projects, approvals]
---

# A project with a live Claude session has a sidecar after a restart

## Purpose

Confirms what FEAT-0171 promises: a project with a live Claude session can answer its permission prompt from its card, even when it has not been opened since the cockpit restarted.

## Setup

- The cockpit app on a build with TASK-0755.
- Two projects, A and B, each with a Claude session running in a cockpit terminal. A third project, C, with no session.

## Steps

1. Open project A only, then restart the cockpit.
2. Wait 15 seconds; read the Projects panel.
3. In project B's session, ask for something that raises a permission prompt.
4. Answer it with Allow from B's card, without opening B.
5. Open project B.

## Expect

- Step 2: A is open; B and C are not.
- Step 3: the prompt appears in B's card, with its command and Allow and Deny.
- Step 4: B's session continues, as with FEAT-0159's Allow.
- Step 5: B opens at once, with no sidecar starting message.
- Throughout: C has no sidecar (its card keeps its saved facts).

## Agent pre-walk, 2026-10-29

This is an agent's walk, not Edwin's, and it marks nothing: the status and `last_verified` are unchanged.

Venue: main at 0044f94. The cockpit was not restarted, so the window and the Projects panel were not seen. The shell's own built modules ran under Node with stand-ins for Electron's window and the workspace list, as `desktop/tests/live-sessions.test.mjs` does: `sidecar.js`, `agent-focus.js`, `approvals.js` and `live-sessions.js`. Each started real Python sidecars on scratch projects A, B and C. The selection also ran, read only, on this Mac's real cockpit tmux panes and process table.

| Step | Walked | Result | What was seen |
| --- | --- | --- | --- |
| 1 | No: it needs the cockpit restarted | Not walkable | Read only instead: the shell's selection, run on the 11 real cockpit panes, chose 8 that run Claude; a restart would start up to 8 sidecars, one at a time, 4 seconds after start-up. |
| 2 | Partly: the shell's background start, not the Projects panel | Pass | A was opened and marked opened. B's sidecar started in the background in 208 ms; B was not marked opened, and its approvals were watched. C got no sidecar. On full-size copies of this repo's docs, three background starts in a row took 610 ms each, so 8 would finish about 9 seconds after start-up. |
| 3 | Partly: the plugin's ask posted to B's background sidecar as the plugin posts it; no live Claude session, and the card not seen | Pass | The ask returned an approval with `wait_ms: null`. The shell's `approvals.js` held it for B with its command (`rm -rf build/`), and told the window. |
| 4 | Partly: Allow through the shell's `approval:answer` handler | Pass | The answer returned `ok: true`, status `granted`, and the plugin's next read of the approval shows `granted`. Whether the session then continues needs a live session. |
| 5 | Yes, through the shell's open handler | Pass | Opening B took 1 to 2 ms, kept the same address, and sent one `ready` for B and no other sidecar event. The renderer shows "Starting cockpit…" until that `ready` arrives, as it does for any project already running. |
| Throughout | Yes | Pass | C had no sidecar. |

One defect was found and fixed in [[TASK-0802-A-Sidecar-Started-In-The-Background-Leaves-The-Open-Projects-Focus-Alone|TASK-0802]]. After B's sidecar started in the background, `cockpit focus FEAT-0001` in A, the project on screen, reached the window zero times. `cockpit focus FEAT-0172` in B reached it once, and the window would have opened B's path inside A. The cause: the background start subscribed the window to B's focus events, and the window has only one subscription. After the fix the same walk shows A's focus reaching the window and B's not, and a new test in `desktop/tests/live-sessions.test.mjs` fails without it.

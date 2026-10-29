---
type: "[[risk]]"
id: RISK-0013
aliases: ["RISK-0013"]
title: "Once a cockpit click approves a Claude permission prompt, anything that can make that click, or forge the request behind it, can run a command in a Claude session"
status: open
owner: user:edwin
created: 2026-10-14
updated: 2026-10-29
source: ["[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]], risk scan item 3", "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]], risk scan 2026-10-14"]
likelihood: low
impact: high
mitigation:
  - "[[TASK-0664-The-Sidecar-Requires-The-Shells-Secret-To-Answer-A-Prompt-Or-Deliver-One]]: the answer route requires a secret only the shell's main process holds, given to the sidecar on standard input"
  - "[[TASK-0665-The-Plugin-Asks-The-Cockpit-Before-The-Terminal-And-Never-Widens-A-Deny]]: the plugin only turns an ask into an answer, never changes an allow or a deny, and offers only a command short enough to show in full"
  - "[[TASK-0666-The-Needs-You-Card-Answers-A-Permission-Prompt]]: the renderer never holds the secret; the main process sets the actor"
  - "[[TASK-0667-Tests-Prove-A-Deny-Survives-And-An-Answer-Without-The-Secret-Is-Refused]]: tests that fail when any of these guards is removed"
related: ["[[RISK-0012-A-Local-Request-Can-Put-A-Prompt-Into-A-Claude-Session]]", "[[RISK-0005-The-Write-Surface]]", "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]", "[[RISK-0004-Hook-Injection-Surface]]", "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]", "[[REQ-0026-Only-Human-Owned-Transitions]]", "[[REQ-0027-Every-Write-Guarded]]", "[[ADR-0009-The-Principal-Is-A-Role]]"]
---

# Approving in the cockpit runs a command

## Description

After [[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]], pressing Approve on a Needs you card lets a Claude session run the tool it asked for, often a Bash command. Before, an answer in the cockpit changed only a record. So whatever can produce an accepted answer can now run a command with the session's permissions.

**Why this is a new note and not part of RISK-0012.** [[RISK-0012-A-Local-Request-Can-Put-A-Prompt-Into-A-Claude-Session]] is about putting words into a session; the model still decides what to do and its permission prompts still apply. This risk is about removing the permission prompt itself. The mitigation is shared (the same secret guards both routes), so RISK-0012 gains a line pointing here instead of absorbing it.

**Who could produce an accepted answer, and what stops each.**

- **A script in a page the cockpit's viewer frames** ([[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]). Stopped by the secret: the page cannot read it, and the custom header forces a preflight the sidecar does not answer.
- **The agent itself, through any tool it is allowed that can reach localhost** (`curl` to the sidecar). Stopped by the secret, as long as the agent cannot read it. It is not in any environment variable, file, argument or terminal the agent can reach; it reaches the sidecar on standard input.
- **Any other program running as the same user.** Same as the agent.
- **A delegated principal** ([[ADR-0009-The-Principal-Is-A-Role]]). Edwin decided on 2026-10-14 that `agent:principal` may answer. No path that holds the secret answers as it, so today it cannot. Since [[TASK-0785-The-Reviews-Findings-Are-Fixed|TASK-0785]] an answer carrying the secret is recorded under the Mac's user whatever its body names, so a principal answering through the secret would be recorded as Edwin. A future path that answers as the principal must be decided on its own.

**The secret now travels with every write the window makes (2026-10-29).** Until [[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered|TASK-0754]], the shell sent the secret on two routes only: answering a permission prompt and handing a prompt to a session. TASK-0754 added an IPC channel, `sidecar:write` (`desktop/src/ipc/sidecar-write.ts`), that sends the secret on **any** `/api/` route the window's page names, `/api/cockpit/approve` included. Found by FEAT-0170's review, round 1. This widens what can produce a signed request: before, only the main process's own approval code could; now any script running in the window's own page can, by calling `sidecarWrite` with the approve route and an approval ID it has read.

**The limit that holds.** The channel refuses a call from a frame inside the window (`evt.senderFrame.parent` is set), so a framed design page, note HTML or agent widget cannot use it. What is left is script in the window's own page, which is the cockpit's own code; such a script could already press Approve on the card. Not changed: the route list is not narrowed to the routes the window uses. If it should be, that is a decision for Edwin, filed nowhere yet.

**What the secret does not stop.**

- **Driving the cockpit window itself.** A program that can click in the window, or that connects to the app's Chrome debugging port when the app is started with `--remote-debugging-port` (as it has been for development, on port 9222), can press Approve as the person does. The secret proves the request came from the shell, not that a person pressed the button.
- **Typing into the terminal.** The same user can already answer a terminal permission prompt with `tmux -L <socket> send-keys`. That predates this feature and is unchanged by it. The secret makes the HTTP path no weaker than that one; it does not make the machine safe from a hostile same-user process.
- **The plugin's read of its answer.** The plugin finds out whether the person answered with `GET /api/cockpit/approvals?approval_id=…`, which needs no secret, at the address in `hook-env`. A same-user process that rewrites `hook-env` in the app's data folder, or that answers on the sidecar's port after the sidecar exits, could hand the plugin a grant. Both need a process running as the person, which can already type into the terminal (the item above). Found by FEAT-0159's review, round 1, 2026-10-21.
- **Approving the wrong thing.** A person who approves a command they did not read runs it. The card shows the input in full and the plugin does not offer an input it cannot show, but the click is still the person's.

## Mitigation

- The answer route requires the shell's secret, checked with a constant-time comparison after loopback and the JSON content type ([[REQ-0027-Every-Write-Guarded]]).
- The secret is made per sidecar spawn, held only in the shell's main process, and given to the sidecar on standard input, closed after one line.
- The renderer never holds it. The main process sets the actor to the macOS account's person.
- The plugin calls `next(e)` first and changes only an `ask`, so a refusal by the person's own rules or PreToolUse hooks is final. A fault in the hook leaves the verdict beneath.
- The plugin offers only real calls, never a question or plan approval, never a call whose organization ceiling is `ask`, and never an input over 16 KB.
- A wait of 0 turns cockpit answering off for a workspace.
- **Built 2026-10-14.** The secret: [[TASK-0664-The-Sidecar-Requires-The-Shells-Secret-To-Answer-A-Prompt-Or-Deliver-One]]. The plugin's rules, plus one the live run added: an ask is offered only in manual (`default`) or `acceptEdits` mode, where a person would be asked anyway ([[TASK-0665-The-Plugin-Asks-The-Cockpit-Before-The-Terminal-And-Never-Widens-A-Deny]]). The main process as the only answerer, with the person's account as actor: [[TASK-0666-The-Needs-You-Card-Answers-A-Permission-Prompt]]. Each guard is shown to fail its test when removed, and a real PreToolUse deny was checked in a live session: [[TASK-0667-Tests-Prove-A-Deny-Survives-And-An-Answer-Without-The-Secret-Is-Refused]] (`tests/test_answerable_approval_promises.py`, `desktop/plugin/claude-code/tests/approval.test.ts`).

## Triggers

- An approval is `granted` in `.cockpit/approvals.json` with no matching click in the window.
- The secret appears in any file, environment, log or response (the leak test in TASK-0667 fails).
- The app is run day to day with `--remote-debugging-port` while cockpit answering is on.
- A second answer path is built ([[FEAT-0079-Supervision-From-A-Phone]], a delegation runner).
- The window's page loads script from anywhere but the app's own files, which would let that script use `sidecar:write` with the approve route.

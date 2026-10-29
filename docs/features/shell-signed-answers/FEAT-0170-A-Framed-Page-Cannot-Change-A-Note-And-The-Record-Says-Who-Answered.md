---
type: "[[feature]]"
id: FEAT-0170
aliases: ["FEAT-0170"]
title: "A page framed in the cockpit cannot change a note, and every answer says whether Edwin or an agent gave it"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-10-29"
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Who answered', D8 and round 3"
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "No page framed in the cockpit, whether a design page, a note's HTML or an agent's widget, can make a write the sidecar accepts. Every write that answers for Edwin carries the shell's secret and is recorded under his name; any other write is recorded as an agent's. Nothing is refused for lacking the secret (Edwin, 2026-10-29: 'Record who, refuse nothing')."
requirements: []
tasks:
  - "[[TASK-0753-A-Framed-Page-Cannot-Make-A-Write]]"
  - "[[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]]"
  - "[[TASK-0785-The-Reviews-Findings-Are-Fixed]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_round: "2"
review_response: "All eight findings are fixed in TASK-0785: a signed write is always Edwin's, the window sends no name, DNS rebinding and a framed page opened as a tab are refused, the note no longer promises a refusal, and RISK-0013 records the wider reach of the secret."
review_response_date: 2026-10-29
related:
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
  - "[[REQ-0027-Every-Write-Guarded]]"
  - "[[REQ-0028-Evidence-Names-Its-Witness]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[RISK-0008-The-Sandbox-Is-The-Only-Boundary]]"
  - "[[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]]"
  - "[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
---

# A framed page cannot change a note, and the record says who answered

## Goal

A page framed in the cockpit cannot change a note, and every answer says whether Edwin or an agent gave it. No write is refused for lacking the shell's secret; the record only says who made it. Edwin decided this on 2026-10-29: "Record who, refuse nothing" ([[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered|TASK-0754]]). The goal until then also said "a transition only Edwin may make is refused without the secret"; that part was dropped by his decision. This is the first prerequisite of [[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar|PHASE-047]]: the bar will frame an agent's widget (D8), and an answer from the bar must be provably Edwin's.

## Scope

In scope:

- **Close ISS-0301.** Today a framed page passes the sidecar's only write gate, `_require_loopback`, because it runs on the same Mac. The `Content-Type` guard from TASK-0632 forces a preflight, but nothing else stops a write. This feature makes every write route refuse a request a framed page can send (TASK-0753).
- **Who answered.** The shell already holds a per-sidecar secret, sent in `X-Cockpit-Secret` from its main process for two routes (FEAT-0159, TASK-0664). This feature makes the secret the mark of Edwin's answers on every route that records a human verb: a status transition, a review verdict, a tick, a check verdict, an approval. A write without it is recorded as the agent's (TASK-0754). ~~A transition reserved for Edwin under REQ-0026 is refused.~~ Dropped by Edwin on 2026-10-29: "Record who, refuse nothing." Nothing is refused for lacking the secret.
- **Stop claiming `user:edwin` from the page.** The renderer sends `actor: 'user:edwin'` or `reviewer: 'user:edwin'` in the request body at about ten places (`desktop/src/renderer/renderer.ts`, lines 2136, 2313, 7776, 7791, 7867, 7893, 8046, 8563, 8716 and 9090 on 2026-10-29). Any request can claim the same. The sidecar decides the actor from the secret instead.

Out of scope:

- The bar and its cards (FEAT-0172).
- Logins for the phone or tablet reader (REQ-0034, PHASE-029). The `0.0.0.0` render surface stays read-only.

## Acceptance

- A page framed by the cockpit's viewer, with scripts allowed, sends a write to its own sidecar with each of the four content types a browser sends without asking (`text/plain`, form-encoded, multipart, absent) and with `application/json`; the sidecar changes nothing in every case.
- A write sent by the cockpit for Edwin (a status transition, a review verdict, a tick, a check verdict, an approval) is recorded under his OS username, and the request body cannot change that name.
- The same write sent from a terminal on the same Mac without the shell's secret (for example with `curl`, or through the `cockpit` CLI) is recorded as an agent's, and is not refused. ~~If it is a transition only Edwin may make, it is refused with a message that says so, and the note is unchanged.~~ Dropped by Edwin on 2026-10-29: "Record who, refuse nothing."
- Agent writes the cockpit already accepts without the secret (`cockpit focus`, `cockpit signal`, agent hooks, the dispatch queue) keep working.
- The renderer never holds the secret.
- ISS-0301 is shown to Edwin before it is set to `fixed` ([[ISS-0313]]).

## Verification

Not built yet.

## Findings

- `_require_shell_secret` exists (`src/project_os_cockpit/server.py`, about line 2252) and guards two routes today: `POST /api/cockpit/approve` and `POST /api/cockpit/deliveries`.
- `server.py` has 43 calls to `_require_loopback(`. Each write route needs a decision: Edwin-only (secret required), agent-allowed (recorded as agent), or either (recorded as whichever).
- ISS-0301 lists three cheap layers not yet made: an `Origin` or `Sec-Fetch-Site` check on writes, a Content-Security-Policy on framed files, and the secret itself. A sandboxed frame sends `Origin: null`.
- [[RISK-0008-The-Sandbox-Is-The-Only-Boundary]] and [[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]] should be re-read once this lands.

## Risk scan

One trigger applies: a security boundary changes. RISK-0008 and RISK-0013 already cover it; no new risk note.

## Review

Round 1, 2026-10-29: two reviewers with clean context read commits 67c9cd1 and 9e3af22. Verdict: changes requested. Every finding is fixed in [[TASK-0785-The-Reviews-Findings-Are-Fixed|TASK-0785]].

| # | Finding | Verdict | What was done |
| --- | --- | --- | --- |
| 1 | A write carrying the shell's secret is recorded under whatever name its body gives, so `user:mallory` is recorded as that. Criterion 2 says the body cannot change the name. | Holds | `_who` now returns `user:<OS username>` for every signed write and ignores the body. The `agent:principal` exception was dropped: no caller that holds the secret sends it (the shell's approvals, dispatch queue and window writes, and Deck's approvals; checked 2026-10-29). The approve route still refuses a signed body naming an agent other than the principal, so FEAT-0159's promise holds; the body can get an answer refused, never renamed. |
| 2 | The window still sends a name: `release-test.ts` sends `user:edwin`, and `loadDispatchActor()` sends a name from local storage on four routes and in the acceptance evidence. TASK-0754's Result line claimed none did. | Holds | Both removed. The acceptance evidence now reads `accepted in cockpit run`; the sidecar's own `(who, date)` on the tick line is the witness REQ-0028 asks for. No renderer file sends `actor`, `reviewer`, `by` or `runner`. |
| 3 | Only `/api/notes/transition` is tested for naming. | Holds | `tests/test_who_answered.py` adds the tick and review-verdict routes: signed is `user:<OS user>`, unsigned claiming `user:` is `agent`. Making either route read the body's name fails two tests. |
| 4 | DNS rebinding passes the Origin check: a page on `evil.example:8765` re-pointed at 127.0.0.1 sends matching `Origin` and `Host`. | Holds | A matching pair now counts only when `Host` is `localhost` or an IP address (`_host_is_an_address`). No `Origin` is still allowed. Tested; removing the address check fails the test. |
| 5 | The Electron test passes with the Origin check removed, because the `Content-Type` guard stops every framed write first. | Holds, in part | No request a framed page can send passes the `Content-Type` guard: a JSON write needs a preflight the sidecar answers 501. The test now records which guard answered and requires the Origin check's 403 on every framed write, so removing the check fails it. Its docstring says plainly that the urllib tests are the Origin check's proof, and why. |
| 6 | A `/framed/` page opened as a tab, outside a frame, has the sidecar's own origin, so its writes pass the Origin check. | Holds | Framed files carry `Content-Security-Policy: connect-src 'self'; sandbox allow-scripts`. The Electron test opens such a page as a window; without the sandbox it ticked a box. The viewer and the bar's widget frame already use exactly `sandbox="allow-scripts"`; their tests pass. |
| 7 | The goal, the "Who answered" scope bullet and criterion 3 still promise a refusal Edwin dropped. | Holds | Amended above, quoting him, with the old wording struck or explained. |
| 8 | `sidecar:write` sends the secret on any `/api/` route, approvals included. | Holds | Recorded in [[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command|RISK-0013]] as a widening, with the limit that holds: a frame inside the window cannot use the channel. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All eight findings are fixed. Each fix was broken on purpose and a test failed: a signed write named by its body (6 tests), the approve route's refusal (4), the tick and review-verdict naming, the DNS-rebinding Host check, the Origin check in the Electron test (fails at line 279), and the sandbox policy on `/framed/` (fails in Python and at line 271 of the Electron test). The note's goal, scope and criterion 3 and RISK-0013 were read and state Edwin's decision.

The reviewer first ran out of its 15-call budget with findings 5 to 8 unchecked and was sent back to finish them in the same context.

## Links

- Plan: `plan/PLAN.md` beside this note
- Tasks: [[TASK-0753-A-Framed-Page-Cannot-Make-A-Write]], [[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]], [[TASK-0785-The-Reviews-Findings-Are-Fixed]]
- Acceptance check: [[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]

## Decision record

> [!note] Accepted at review — 2026-10-29 (user:edwin)
> Answered in the bar, asked by agent:claude: Accept FEAT-0170 at review: A page framed in the cockpit cannot change a note, and every answer says whether Edwin or an agent gave it

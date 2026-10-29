---
type: "[[task]]"
id: TASK-0785
aliases: ["TASK-0785"]
title: "The review's findings on FEAT-0170 are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-one independent review of FEAT-0170 (two reviewers, clean context, 2026-10-29), commits 67c9cd1 and 9e3af22"]
parent: "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0753-A-Framed-Page-Cannot-Make-A-Write]]", "[[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]]", "[[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]]", "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"]
tests: ["[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
---

# The review's findings on FEAT-0170 are fixed

Two reviewers read FEAT-0170's commits from a clean context on 2026-10-29. Each box below is one of their findings. A reviewer reports and the author fixes (QUALITY.md, "A finding is fixed in the feature that caused it").

## Definition of Done
- [x] **1. A signed write can name anyone.** A write carrying the shell's secret is recorded as `user:<OS username>` whatever its body names. The delegated-principal exception is kept only if a caller holding the secret really sends `agent:principal`.
- [x] **2. Pages still claim a name.** No page in the cockpit window sends `user:edwin` or a name from local storage: `release-test.ts` (picture attach), `loadDispatchActor()` and the four writes it feeds, and the acceptance evidence text.
- [x] **3. Naming is tested on more than one route.** `/api/notes/tick` and `/api/notes/review` each record a signed write as `user:<OS username>` and an unsigned write claiming `user:` as `agent`; each test fails when its route reads the name from the body.
- [x] **4. DNS rebinding passes the Origin check.** When a write carries `Origin`, it is accepted only if `Host` is `localhost` or an IP address, never a DNS name. No `Origin` is still allowed. Tested.
- [x] **5. The Electron test does not prove the Origin check.** Either one framed-page attack reaches the Origin check, or the test and this note say plainly that the urllib tests are its proof, and why.
- [x] **6. A `/framed/` page opened at the top level has the sidecar's origin.** Framed responses carry a CSP `sandbox allow-scripts`, so such a page always has an opaque origin. FEAT-0148's viewer, FEAT-0176's widget frame and the design pages still work; their tests pass.
- [x] **7. The note still promises a refusal.** FEAT-0170's goal, its "Who answered" scope bullet and criterion 3 say what Edwin decided on 2026-10-29 ("Record who, refuse nothing"), with the old wording kept visible.
- [x] **8. `sidecar:write` widens what the secret reaches.** RISK-0013 records that the shell now sends the secret on any `/api/` route the window names, approvals included, and the limit that holds.
- [x] Each fix is broken on purpose and a test fails; the change is restored and the tests pass.

## Steps
- [x] Find every caller that sends the secret and check whether any names `agent:principal`.
- [x] Change `_who`, `_require_own_origin` and `_serve_framed_file` in `src/project_os_cockpit/server.py`.
- [x] Remove the names the renderer sends; let the tick's own `(who, date)` carry the witness.
- [x] Add the tests; run the framing, card-widget and origin tests and the desktop suite.
- [x] Amend FEAT-0170 and RISK-0013.

## Notes
The review table, with each finding's verdict, is in FEAT-0170's `## Review` section.

## Result (2026-10-29)

- **Finding 1.** `_who` returns `user:<OS username>` for every signed write. Who sends the secret was checked: the shell's approvals (`personActor()`), its dispatch queue (no name), its window writes through `sidecar:write` (no name since finding 2) and Deck's approvals (`answerCockpitApproval`). None sends `agent:principal`, so the exception was dropped. The approve route still hands a signed body naming another agent to `answer_open`, which refuses it, so FEAT-0159's promise 2 holds.
- **Finding 2.** `release-test.ts` and the acceptance run's four writes send no `actor`; `loadDispatchActor()` is removed; `acceptanceEvidence()` returns `accepted in cockpit run`.
- **Finding 3.** Four tests in `tests/test_who_answered.py` cover `/api/notes/tick` and `/api/notes/review`.
- **Finding 4.** `_host_is_an_address` in `server.py`; `test_a_page_on_a_rebound_name_cannot_tick_a_box`, `test_the_sidecars_own_page_by_address_still_writes` and 11 cases of the address rule.
- **Finding 5.** No framed request passes the `Content-Type` guard (the JSON preflight is answered 501). The Electron test now records the status each write got and requires the Origin check's 403; its docstring and TASK-0753 name the urllib tests as the Origin check's proof.
- **Finding 6.** `FRAMED_CONTENT_SECURITY_POLICY = "connect-src 'self'; sandbox allow-scripts"`. The Electron test opens `/framed/attack.html` as a window; without the sandbox that page ticked box three. `tests/test_framing.py`, `tests/test_card_widget.py`, `desktop/tests/bar-widget.test.mjs` pass.
- **Finding 7.** FEAT-0170's goal, scope and criterion 3, and its PLAN, quote Edwin's decision with the old wording struck.
- **Finding 8.** RISK-0013 has a paragraph on `sidecar:write` and a new trigger.
- **Mutations, each failing a test:** a signed body's name taken (5 failed); the approve route taking a signed agent as Edwin (4); the tick route reading the body's name (2); the review route reading it (2); any `Host` name accepted (1); the Origin check removed (the Electron test, 415 instead of 403); the CSP sandbox removed (2, one of them the Electron box three).
- **Runs:** 488 passed, 1 skipped across the 26 Python files that touch the secret, framed files or naming; desktop 458 passed.
- Change note: [[CHG-20261029-O-A-Signed-Write-Is-Always-Edwins-And-A-Framed-Page-Never-Has-The-Sidecars-Origin]].

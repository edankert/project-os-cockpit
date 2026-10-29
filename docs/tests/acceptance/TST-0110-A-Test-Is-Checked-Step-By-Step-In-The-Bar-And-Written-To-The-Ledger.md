---
type: "[[test]]"
id: TST-0110
aliases: ["TST-0110"]
title: "A test is checked one step at a time in the bar, the step is highlighted in the note, and Send writes the ledger result the release test page writes"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "The Verify row of an acceptance test's note, button 'Check in the bar'"
command: ""
last_verified: ""
covers: ["[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"]
issues: []
tasks: ["[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]", "[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]", "[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[ADR-0037-A-Verdict-Is-An-Event]]", "[[REQ-0028-Evidence-Names-Its-Witness]]"]
area: ""
after: []
tags: [test, acceptance, bar, checks, ledger]
---

# A test is checked one step at a time in the bar, and Send writes its ledger result

## Purpose

Confirms what FEAT-0175 promises. Edwin checks an acceptance test from the bar above the terminal, one step at a time, with the step highlighted in the test note above. A number key gives a step its result. A failed step needs one line and becomes an issue at triage. Nothing is written until Send, and Send writes the result the release test page would write for the same answers.

## Setup

- The cockpit app on a build with FEAT-0175, with a project whose notes you may change.
- A copy of any acceptance test, saved as the fixture `TST-A`. It has five steps under `## Steps`, each step a numbered line. Make a second copy of it, `TST-B`.
- A working ledger for one platform, for example `docs/releases/ledgers/WORKING-ios.json`, so the bar knows where to record. Copy the file aside to compare afterwards.
- No open card in the bar.

## Steps

1. Open `TST-A`. On its Verify row press "Check in the bar". Expect: the bar shows "Step 1 of 5" with the first step's words, its expectation, and the five results on keys 1 to 5. The same step is highlighted in the note above.
2. Press 1. Expect: the bar shows step 2 and the note highlights step 2. Step 1 is marked in the note as passed.
3. Press 2 (partial), type "the light is dim", press Enter. Expect: the bar waited for the line before moving on, then shows step 3. Pressing `d` or `a` while a step is on screen does nothing.
4. Press 3 (fail), type "the light stays dark", press Enter. Press 4 (blocked), type "no device", press Enter. Press 5 (not applicable), type "not on this phone", press Enter. Expect: after the fifth step the bar shows every step with its result and a section "What Send writes", which names one result for `TST-A` (fail), the joined lines, an issue at triage for step 3, and a line under Decision record. It says nothing is written until you press Send.
5. Compare the ledger file with the copy from Setup, and list the project's issues. Expect: the ledger is unchanged and no issue exists yet. Press `b` once, then press Enter on the step that already has a result, to see that going back keeps what you recorded.
6. Press `a` (Send). Expect: the bar is quiet. The ledger has one new line for `TST-A`: result `fail`, `method: manual`, `by` your user name, reason "check 2: the light is dim; check 3: the light stays dark; check 4: no device; check 5: not on this phone" (the word is "check", as the release test page writes it). One new issue exists at `triage` whose `reported_by` is your user name, which links `TST-A` and names step 3 with "the light stays dark". `TST-A` has a new line under Decision record that says what was sent.
7. Open the release test page for the same platform. Find printed checks that cite `TST-B` (any five; if none do, add `TST-B` to the printed checks of one section). Enter the same five results there that you gave in the bar (pass, partial "the light is dim", fail "the light stays dark", blocked "no device", not applicable "not on this phone"), and let the page write its result to the ledger. Compare the ledger lines for `TST-A` and `TST-B`. Expect: the same result `fail`, the same `method`, the same `by`, and reasons of the same form, `check N: ...` joined by `; `. The only differences are the check id, the time, and the number N, which is the printed check's number on the page and the step's number in the bar.

## Not this check

- The release test page and the walk it replaced. Neither changes.
- The card kinds for questions, edits and widgets (FEAT-0172, FEAT-0174, FEAT-0176).

## Agent pre-walk, 2026-10-29

This is an agent's walk in the live harness (`desktop/harness/live-harness.html` in a hidden Electron window, over a scratch sidecar on a copy of `docs/` at main 0044f94), not Edwin's. It marks nothing: the status, `last_verified` and the real ledger are unchanged. The harness has no shell secret, so every answer is recorded as `agent` and no answer is typed into a session (`delivery: not-sent, unsigned`); a move that needs Edwin's signature is refused there by design. Screenshots are in the walking session's scratchpad, named `walkB-*.png`.

Fixtures, in the scratch copy only: TST-A was TST-9901 and TST-B was TST-9902, each with five numbered steps carrying an inline "Expect:". The ledger was the copy's `WORKING-macos.json`, the only one, so the bar chose macos. For step 7, a section "Walk fixture" was added to the copy's `RELEASE-TEST.md` with a written procedure whose five printed checks cite `TST-9902.1` to `.5`.

| Step | Walked | Result | What was seen |
|---|---|---|---|
| 1 | Walked | Pass | "Check in the bar ▸" on the Verify row showed "Step 1 of 5 · results go to the macos ledger", the step's words, its expectation and the five results on keys 1 to 5. The step's words were highlighted in the note's Steps list. |
| 2 | Walked | Pass | `1` moved the bar to step 2. Step 1 was marked as passed in the note and step 2 was highlighted. |
| 3 | Walked | Pass | `2` opened a one-line box and the bar stayed on step 2 until Enter; then it showed step 3. With step 3 on screen, `d` and `a` did nothing and the card stayed open. |
| 4 | Walked | Pass | After the fifth step the bar listed every step with its result and line, and "What Send writes": one result for TST-9901, "Fail — check 2: the light is dim; check 3: the light stays dark; check 4: no device; check 5: not on this phone", an issue at triage for step 3, and a line under Decision record. It said nothing is written until Send. |
| 5 | Walked | Pass | The ledger matched its copy and no issue had been added. `b` showed step 5 with "Recorded: N/A — not on this phone. ⏎ keeps it."; Enter kept it and returned to the list. |
| 6 | Walked | Pass | After `a` the bar was quiet. The ledger gained one line for TST-9901: `fail`, `method: manual`, the reason above, `by: agent` (the harness's unsigned witness; Edwin's name in the app). An issue at `triage` was created with `reported_by: "agent"`, linking TST-9901 and naming step 3 and "the light stays dark". TST-9901 gained a Decision record line saying what was sent. |
| 7 | Walked | Pass | The release test page for the fixture section showed five printed checks citing TST-9902. Entering the same five results wrote one ledger line for TST-9902 when the fifth was given. It matched TST-9901's line in result, method, `by` and reason, word for word. |

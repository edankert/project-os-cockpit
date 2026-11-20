---
type: "[[change]]"
id: CHG-20261120-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter
title: "A design decision or a check verdict sent under a name starting agent: is refused unless the name carries its charter, as an acceptance run already was"
status: merged
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[TASK-0825-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/note_writes.py", "src/project_os_cockpit/server.py", "tests/test_agent_verdicts_need_a_charter.py", "docs/reference/cockpit-capability-register.md"]
platforms: []
issues: ["[[ISS-0324-The-Sidecar-Does-Not-Refuse-An-Agent-On-Decide-Or-Mark-Check]]"]
features: []
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[REQ-0029]]", "[[CHG-20261029-C-The-Record-Says-Whether-Edwin-Or-An-Agent-Made-A-Write]]", "[[project-os-deck#FEAT-0029]]"]
---

# Decide and mark-check refuse an agent that names no charter

## Summary

`POST /api/notes/decide` and `POST /api/notes/mark-check` now refuse a reviewer or tester whose name starts with `agent:`, such as `agent:claude`, with a 400 and nothing written. A delegate is still accepted when its name carries its charter and delegation, the name `charter.witness()` builds. `POST /api/notes/acceptance-run` has applied this rule since TASK-0334; the three routes now share it.

Deck notices: its FEAT-0029 asked for this guard in the sidecar, and a refusal now arrives as `{"ok": false, "error": "'agent:claude' is a delegate but names no charter — a delegated decision must carry its charter and delegation (REQ-0029)"}`. For a check the word is "check verdict" instead of "decision".

## What did not change

- **A write without the shell's secret that sends no name is still accepted.** The sidecar records it as `agent`, as it has since TASK-0754. Edwin decided on 2026-10-29 to "record who, refuse nothing", so the bare name `agent` passes, and so does an agent's own label such as `model:claude-opus-5`. This is a rule about the name a caller gives itself. It does not prove who the caller is.
- **Deck's request for person-only verdicts is not met.** Refusing every name that is not `user:…` would refuse every unsigned write, Deck's included ([[project-os-deck#ISS-0093]]), which the 2026-10-29 decision rules out.
- A `needs-re-run` records the change that invalidated a check, not a tester, so it is not checked.
- `POST /api/notes/review` keeps accepting any reviewer name. ISS-0324 names only decide and mark-check.
- The acceptance run's refusal is word for word what it was.

## Impact

- No screen changed: this is a refusal in the sidecar's write routes. A refused write shows the sidecar's error where the client already shows one.
- **Sidecar**: `note_writes.refuse_undelegated_agent` holds the rule. `stamp_acceptance_run`, `stamp_decision` and `record_verdict` call it. A release settle and a check card answered in the bar reach it through `record_verdict`: the settle lists each refused check under `refused`, and the card route answers 409 and reopens the card. That is read from the code; neither has a test of its own. `_serve_mark_check` calls it before its pre-ledger branch, `mark_check`, which records no name.
- **Capability register**: `api.write.notes` gains a dated line.
- Takes effect in a sidecar started after this commit.

## Verification

`tests/test_agent_verdicts_need_a_charter.py`, 22 tests. At the function level, `stamp_decision` and `record_verdict` refuse `agent:claude`, `agent:principal` and `Agent:Worker` and leave every file byte-for-byte unchanged; they accept `user:edwin`, `agent`, `model:claude-opus-5` and a delegate witness. Through a live sidecar without the secret, `decide` and both branches of `mark-check` refuse `agent:claude` with a 400 and change nothing, and still record a request with no name. Seven deliberate breaks each failed at least one test: removing any of the four calls, dropping the charter exemption, refusing the bare `agent`, and matching case-sensitively.

Full Python run: 2733 passed, 34 skipped, 7 failed. The same 7 fail on a clean checkout of the parent commit, and none touches these routes. Six pass with `COCKPIT_NO_INSTRUMENT` unset: this session's environment sets it, and it switches the agent-state hook off. The seventh expects the checkout's folder to be named `project-os-cockpit`, and this worktree's is not.

## Documentation Coverage (All Types Considered)

- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: updated
- tests: new
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups

- [ ] Deck can widen FEAT-0029's narrowed criterion back to "the sidecar refuses an agent", for names that start with `agent:`.

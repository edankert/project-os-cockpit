---
type: "[[task]]"
id: TASK-0825
aliases: ["TASK-0825"]
title: "A design decision and a check verdict are refused from a reviewer or tester named agent: unless it names its charter, as an acceptance run already is"
status: done
phase: ""
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[ISS-0324-The-Sidecar-Does-Not-Refuse-An-Agent-On-Decide-Or-Mark-Check]]", "Work order 2026-11-20: take ISS-0324 from triage to fixed"]
parent: "[[ISS-0324-The-Sidecar-Does-Not-Refuse-An-Agent-On-Decide-Or-Mark-Check]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]]", "[[CHG-20261029-C-The-Record-Says-Whether-Edwin-Or-An-Agent-Made-A-Write]]", "[[REQ-0029]]", "[[project-os-deck#FEAT-0029]]", "[[project-os-deck#ISS-0093]]"]
tests: []
---

# Decide and mark-check refuse an agent that names no charter

**After this task, `POST /api/notes/decide` and `POST /api/notes/mark-check` refuse a reviewer or tester whose name starts with `agent:`, unless the name carries a charter and a delegation.** That is the rule `POST /api/notes/acceptance-run` has applied since TASK-0334. [[ISS-0324-The-Sidecar-Does-Not-Refuse-An-Agent-On-Decide-Or-Mark-Check|ISS-0324]] asks for exactly this: "refuse an `agent:` reviewer or tester, as `acceptance-run` does, unless a charter allows it."

## Where the rule comes from

`stamp_acceptance_run` in `src/project_os_cockpit/note_writes.py` refuses a witness that starts with `agent:` and fails `charter.is_delegate_witness`. A delegate witness is the name `charter.witness()` builds: `agent:principal` followed by the delegation's and the charter's hashes. `stamp_decision` and `record_verdict` had no such check. They refused only an empty name.

## What this task does not do

Deck's request in its cockpit-adoption reference asked for more: "person-only verdicts". That is not delivered, and on purpose. On 2026-10-29 Edwin decided "Record who, refuse nothing" ([[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered|TASK-0754]]). Since then the sidecar names the writer itself, in `_who` in `server.py`. A write without the shell's secret that sends no name, or claims a `user:` name, is recorded as the bare name `agent`. Refusing that name would refuse every write without the secret. It would also refuse every verdict Deck sends today, because Deck sends the secret only for approvals ([[project-os-deck#ISS-0093]]).

So the bare name `agent` is still accepted and recorded, and so is an agent's own label such as `model:claude-opus-5`. This is a rule about the name a caller gives itself, not a check of who the caller is. An agent that sends no name still gets its verdict recorded, under `agent`.

## The change

- One helper in `note_writes.py`, `refuse_undelegated_agent(name, what)`, holds the rule. `stamp_acceptance_run` now calls it instead of its own copy, and its message is unchanged.
- `stamp_decision` calls it on the reviewer, so `/api/notes/decide` and every other caller refuse the same way.
- `record_verdict` calls it on `by` for a verdict, which covers the ledger branch of `/api/notes/mark-check`. A release settle and a check card answered in the bar also call `record_verdict`: the settle lists each refused check under `refused`, and the card route answers 409 and reopens the card. That is read from the code; neither has a test of its own. A `needs-re-run` records no tester, so it is not checked.
- `/api/notes/mark-check` calls it on the tester before its pre-ledger branch, `mark_check`, which records no name and so cannot check one itself.
- The vendored copy under `tools/cockpit/` is not touched. It already differs from `src/` in many files, and [[ISS-0277-Nothing-Detects-A-Stale-Or-Broken-Vendored-Cockpit|ISS-0277]] covers it.

## Definition of Done

- [x] `stamp_decision` refuses `agent:x` and writes nothing; it accepts a delegate witness, `user:…`, the bare `agent` and `model:…`. *Evidence:* tests "a decision from an agent naming no charter is refused" (3 names, every file byte-for-byte unchanged) and "a decision from a person, a delegate or an unnamed agent is recorded" (4 names).
- [x] `record_verdict` refuses `agent:x` and appends nothing to the ledger; it accepts the same four names. *Evidence:* the two matching check-verdict tests; a `needs-re-run` naming `agent:claude` still records, because it names no tester.
- [x] Through a live sidecar without the secret: `decide` and `mark-check` (both the ledger branch and the pre-ledger branch) refuse `agent:x` and change nothing on disk, and accept a request with no name. *Evidence:* six HTTP tests; each refusal is a 400 whose error says "names no charter".
- [x] `stamp_acceptance_run` keeps its behaviour and its message. *Evidence:* "the acceptance run keeps its refusal word for word" compares the whole message; `tests/test_charter.py` passes unchanged.
- [x] The new tests fail with the guard removed. *Evidence:* seven deliberate breaks, each failing at least one test: each of the four calls removed (4, 4, 1 and 2 failures), the charter exemption dropped (3), the bare `agent` refused (5), a case-sensitive match (2).
- [x] Full Python suite run in the foreground, with its count recorded here. *Evidence:* 2733 passed, 34 skipped, 7 failed in 9 min 19 s. The same 7 fail on a clean checkout of the parent commit `861364c7`. Six pass with `COCKPIT_NO_INSTRUMENT` unset, which this session sets and which switches the agent-state hook off; the seventh expects the checkout folder to be named `project-os-cockpit`, and this worktree is `wt-D-t1`.
- [x] A change note, the register line for `api.write.notes`, ISS-0324 set to `fixed`, and the validator clean. *Evidence:* [[CHG-20261120-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter]]; the dated line on `api.write.notes`; the validator result is in the commit message.

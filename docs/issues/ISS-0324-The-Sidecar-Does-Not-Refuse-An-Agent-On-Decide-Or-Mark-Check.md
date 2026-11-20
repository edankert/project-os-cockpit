---
type: "[[issue]]"
id: ISS-0324
aliases: ["ISS-0324"]
title: "The sidecar refuses an agent only on acceptance-run; decide and mark-check accept any named reviewer"
status: fixed
phase: ""
owner: user:edwin
created: 2026-10-15
updated: "2026-11-20"
source: ["[[project-os-deck#PHASE-0005]]", "[[project-os-deck#REFERENCE-COCKPIT-ADOPTION]]"]
reported_by: agent
question: ""
severity: medium
component: sidecar
parent: ""
related: ["[[project-os-deck#FEAT-0029]]", "[[project-os-deck#FEAT-0028]]", "[[TASK-0825-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter]]"]
tests: []
tasks: ["[[TASK-0825]]"]
---

# The sidecar does not refuse an agent on decide or mark-check

**A design verdict (`/api/notes/decide`) and an acceptance-check result (`/api/notes/mark-check`) are accepted from any non-empty name, including an `agent:` one.** `stamp_decision` in `note_writes.py` raises only on a missing reviewer, and `record_verdict` only requires `by`. Only `stamp_acceptance_run` refuses an `agent:` witness without a charter.

project-os-deck refuses any identity that is not `user:` before it sends, so Deck never writes such a verdict as an agent. But the guard belongs in the sidecar, where every client meets it; Deck's FEAT-0029 had to narrow its criterion ("the same verbs from an agent session are refused") because of this.

## Asked for

- `decide` and `mark-check` refuse an `agent:` reviewer or tester, as `acceptance-run` does, unless a charter allows it.

## Source

Requested in [[project-os-deck#REFERENCE-COCKPIT-ADOPTION]], "Requests to the cockpit", 2026-10-14; found by Claude's review of project-os-deck FEAT-0029 against cockpit `ff08a0c`.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-11-20 (user:edwin)
> The benchmark left four working fixes for this issue on branches. Take one onto main?
> → Accept — option 1: Take bench/routing-D-t1 onto main (answers 400, lets a needs-re-run mark through, three commits, no benchmark files) (proposed)

## Resolution

Fixed 2026-11-20 by [[TASK-0825-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter]] ([[CHG-20261120-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter]]).

**`decide` and `mark-check` now refuse a name starting with `agent:` that names no charter, as `acceptance-run` does.** The rule is one function, `note_writes.refuse_undelegated_agent`, which all three call. A delegate witness built by `charter.witness()` is accepted. Both branches of `mark-check` are covered: the ledger branch through `record_verdict`, and the pre-ledger branch in the route.

**The fuller request in Deck's reference, person-only verdicts, is not delivered.** Since TASK-0754 (2026-10-29) the sidecar records a write without the shell's secret that sends no name as the bare name `agent`. Edwin decided that day to "record who, refuse nothing", so refusing that name, or anything not `user:…`, would go against his decision and would refuse every verdict Deck sends today (project-os-deck ISS-0093). The bare `agent` and a `model:…` label still pass. An agent that sends no name is recorded, not refused.

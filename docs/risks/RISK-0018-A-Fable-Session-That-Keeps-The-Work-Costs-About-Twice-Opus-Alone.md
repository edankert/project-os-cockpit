---
type: "[[risk]]"
id: RISK-0018
aliases: ["RISK-0018"]
title: "A Fable session that keeps the work itself costs about twice what Opus alone costs"
status: open
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]", "[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]", "[[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents]]", "[[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up]]"]
related: ["[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"]
---

# A Fable session that keeps the work costs about twice Opus alone

## Description

After [[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs|FEAT-0186]], every cockpit terminal starts Claude on Fable. The saving depends on Fable handing long runs to sub-agents on Opus and Sonnet. In the benchmark of 2026-11-20, Fable alone cost 2.19 times Opus alone, and Fable with sub-agents 1.34 times ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]).

What a person would notice: sessions cost noticeably more, or use up a subscription's limits sooner, with no visible reason. Nothing can force a hand-over; the instructions and the reminder are advice.

Two smaller hazards ride with it:

- A resumed session keeps the model it was saved with, so an old Opus session stays on Opus and a Fable session stays on Fable, whatever the pin says.
- The new refusal hook on the Agent tool could block a legitimate hand-over if it misreads an agent file.

## Mitigation

- [[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model|TASK-0829]]: a reminder at about 15 tool calls in a turn, and a refusal when a hand-over would override a sub-agent's pinned model.
- [[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents|TASK-0831]]: each worker card shows the share of cost that went to sub-agents, so a session that kept the work is visible.
- [[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up|TASK-0833]]: a second measurement on the built set-up.

## Triggers

- A worker card shows Fable at well over 80% of a long session's cost.
- The re-run in TASK-0833 comes out well above 1.3 times Opus alone. *2026-11-20: it came out at 1.47 for both tasks and 1.30 on the large one ([[REFERENCE-MODEL-ROUTING-RERUN-20261120]]). That is 10% above the first run, and two single runs in the first note differed by 31%, so this trigger is not met.*

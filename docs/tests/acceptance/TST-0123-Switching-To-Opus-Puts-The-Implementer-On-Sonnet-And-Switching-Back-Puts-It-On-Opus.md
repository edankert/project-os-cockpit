---
type: "[[test]]"
id: TST-0123
aliases: ["TST-0123"]
title: "Switching the cockpit to Opus puts the implementer on Sonnet, and switching back to Fable puts it on Opus"
status: active
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
scope: feature
level: acceptance
entrypoint: ""
command: ""
last_verified: ""
covers: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
issues: []
tasks: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]", "[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents]]"]
area: ""
after: ["[[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents]]"]
---

# Switching to Opus puts the implementer on Sonnet, and switching back puts it on Opus

## Purpose

This check proves the switch end to end, as Edwin uses it: one setting changes the model he talks to in a cockpit terminal that is already open, and the implementer sub-agent follows it.

## Setup

- The cockpit app runs a build that includes [[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus|TASK-0837]], and this repository has [[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session|TASK-0836]] synced and committed. Restart the app once after the build, because the built files change while it runs.
- One cockpit terminal for this repository is open, with its shell started after the restart, and no Claude session running in it.
- A small task at `backlog` or `doing` exists to hand over; any task the main session can give the `implementer` will do. Nothing it changes needs to be kept.

## Steps

1. Open the cockpit's settings and choose **Opus** as the model Claude sessions start on.
2. In the open terminal, start `claude`.
3. Look at the line above the Claude prompt and at the strip above the terminal.
4. Ask the session to hand the small task's code change to the `implementer`.
5. When the implementer has returned, look at the split line on the main worker card.
6. Quit Claude. In the settings, choose **Fable**. In the same terminal, start `claude` again and repeat steps 3 to 5.
7. Quit Claude. In the settings, choose **each project's own setting**.

## Expect

- After step 2, the session names Opus 5.5 as its model.
- After step 3, neither the line above the prompt nor the strip above the terminal shows a wrong-model warning.
- After step 5, the split line shows the implementer's share under Sonnet, for example "main 80% · sub-agents 20% (Sonnet 20%)".
- After step 6, the session names Fable, and the split line shows the implementer's share under Opus.
- After step 7, a new `claude` in that terminal runs this repository's own pin, Fable, with no warning.

## Not this check

- Each source of the main model and each refusal is [[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names|TST-0119]]; the shell text and the person's own value are [[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal|TST-0121]].
- That a session acts on the hand-over reminder is [[TST-0116-A-Cockpit-Terminal-Runs-Fable-And-Hands-Long-Work-To-Sub-Agents|TST-0116]].
- A resumed session keeps its saved model ([[RISK-0020-A-Resumed-Session-Keeps-Its-Saved-Model-Whatever-The-Cockpit-Setting-Says|RISK-0020]]); this check starts fresh sessions only.

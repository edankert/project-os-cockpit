---
type: "[[task]]"
id: TASK-0739
aliases: ["TASK-0739"]
title: "A permission prompt sits in its project's card, under the worker that asks"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-27: \"I would need to see some permission prompt examples now based on the redesigned cards\""
  - "Edwin, 2026-10-28: \"Drop the ids, they have no meaning to me anyway. I like the boxed prompts option more but I think we need the prompts near (under/above) the actual project card, it probably needs to look like it is part of the card somehow but not the same as the card. Can you show me more designs like that?\""
  - "Edwin, 2026-10-28, choosing from five drawn layouts: \"Let's go with C, implement this and then restart the cockpit\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0738-Each-Project-Card-Has-A-Line-Around-It]]", "[[TASK-0670-A-Permission-Prompt-Sits-In-The-Needs-You-List-Like-Its-Other-Rows]]", "[[TASK-0737-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page]]"]
tests: []
---

# A permission prompt sits in its project's card, under the worker that asks

Until now a permission prompt was a plain row at the top of the Projects panel, above every card. Once the cards had a line around them (TASK-0738), the plain prompts looked like they were not part of the list. A prompt also sat apart from its project: the planner's prompt could be three rows above the project-os-cockpit card, which said "planner waiting for your permission" as well.

Five layouts were drawn with the same four prompts. Edwin chose C: the prompt sits inside its project's card, in place of the line of the worker that asks. So "main waiting for your permission" becomes main's prompt itself: a red dot, "main wants to run · 3 min", the command, and Approve · Deny. The prompt has a red-tinted background with rounded corners and no line, so it reads as part of the card but not as a card. A prompt handed to the terminal is grey.

The bottom line no longer shows the session and subagent IDs (Edwin: "they have no meaning to me"). A prompt inside a card does not repeat the project's name, because the card's first line names it.

A prompt that matches no worker on the card still goes inside the card, under the workers. Examples are a prompt from another session in the same project, or one from an agent the card has not listed yet. A prompt whose project has no card at all keeps a row of its own at the top of the panel, with the project's name. It is boxed like the prompts in the cards. This reverses [[TASK-0670-A-Permission-Prompt-Sits-In-The-Needs-You-List-Like-Its-Other-Rows]], where Edwin did not want a box. He chose the boxed version over the plain one when he saw both on 2026-10-28.

Approve and Deny are buttons, and the card was one big button. A button inside a button is not valid HTML, and the browser takes the inner one out. So the card's main area becomes an element that acts as a button: it can be focused, and Enter or Space opens it as a click did. A click inside a prompt no longer also opens the card's page.

## Definition of Done

- [x] Each prompt is drawn in its project's card, in place of the asking worker's line. A prompt that matches no worker goes under the workers, and a prompt with no card keeps its own row with the project's name. *Evidence:* `buildAttentionRow` takes the project's prompts and draws each with `buildApprovalRow(..., true)` in place of the worker whose key is its `agent_id` or `main`, in the card's session; the rest go under the workers. `paintAttention` draws a prompt on its own row only when its project has no card.
- [x] No prompt shows a session or subagent ID; a prompt in a card does not show the project's name. *Evidence:* `approvalCardText` has no `session` field; `buildApprovalRow` adds the project's name only when not `inCard`.
- [x] A prompt is a red-tinted box with no line, or grey once handed to the terminal; its dot is red whatever the card's state. *Evidence:* `.ws-approval-row` in `renderer.css`: `--prompt-tint` from `--severity-critical`, 6 px corners, no border; grey `--prompt-tint` for `status-handed-to-terminal`; its own `.ws-approval-dot`.
- [x] The card's main area is no longer a button. It can be focused, and a key opens it. A click inside a prompt does not also open the card's page. *Evidence:* `ws-attention-main` is a `div` with `role=button` and `tabIndex = 0`, a keydown handler for Enter and Space on itself, and a `:focus-visible` ring; an in-card prompt stops a click's propagation.
- [x] Drawn in the live harness at the panel's real width with the four sample prompts. *Evidence:* four sample prompts plus one for a project with no card, at 239 px: main's and the planner's prompts in project-os-cockpit's card, both of main's in your-trainer's, the handed one grey, edankert.com's on its own row with its name.
- [x] Tests cover the placement, the dropped IDs and project name, the box and the clicks; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `project-cards.test.mjs` "a prompt sits in its card in place of its worker…" and "the card's main area is not a button…"; `approval-card.test.mjs` updated for no IDs and the box. 18 mutations each fail a test. Desktop 353 passed. Register: dated lines on `shell.projects.panel` and `shell.agents.permission-answer`; [[CHG-20261028-A-Permission-Prompt-Sits-In-Its-Project-Card]].

---
type: "[[task]]"
id: TASK-0707
aliases: ["TASK-0707"]
title: "A finished agent's card fades and stays until the next prompt, the next worker has a dashed card, and FEAT-0167's criteria are proved"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "S"
due: ""
depends: ["[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[TASK-0706-The-Sidecar-Names-The-Worker-That-Comes-Next]]"]
blocks: []
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# A finished agent's card fades and stays until the next prompt, the next worker has a dashed card, and FEAT-0167's criteria are proved

The last part of the worker cards, and the close-out work for FEAT-0167.

## Definition of Done

- [ ] A finished agent's card fades and stays until Edwin's next prompt, then goes.
- [ ] With `next_worker` served, a dashed card follows the others, in that worker's colour, its line 2 saying what it will do and what it waits for.
- [ ] Renderer tests: the fade; the card going at the next prompt; the dashed card; none when `next_worker` is null.
- [ ] Each of FEAT-0167's 11 criteria is ticked with its proof in the feature's Verification section.
- [ ] TST-0103 is matched to what was built and moved from `draft` to `active`.
- [ ] A change note for this task, with the register's worker-cards row updated in the same commit.

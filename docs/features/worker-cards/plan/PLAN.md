---
type: "[[plan]]"
title: "Delivery plan: each worker has a card in the right pane"
status: draft
owner: user:edwin
created: 2026-10-26
updated: 2026-10-27
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
implements: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
related: ["[[PHASE-045-The-Cockpit-In-Layers]]", "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: the worker cards

Five tasks: the cards from existing data first, then the two new data sources, each followed by the part of the card that draws it. The full order across features is in [[PHASE-045-The-Cockpit-In-Layers|PHASE-045]], "DES-0017's build order".

## Delivery sequence

1. [[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes|TASK-0703]]: the cards with lines 1, 2 and 4, the worker colours, the click that switches the context; the band above the terminal goes. Renderer.
2. [[TASK-0704-The-Sidecar-Keeps-Each-Workers-To-Do-List-From-Its-Task-Tool-Calls|TASK-0704]]: the sidecar keeps each Claude worker's to-do list. Python; new data. *(Retired 2026-10-27 by [[TASK-0720-The-Sidecar-Stops-Reading-Claudes-To-Do-List|TASK-0720]]; Edwin chose to infer the list from the notes.)*
3. [[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares|TASK-0705]]: line 3: the tasks of the worker's feature as squares, with the overview's square, and the sidecar naming the note each worker is on. Python and renderer.
4. [[TASK-0706-The-Sidecar-Names-The-Worker-That-Comes-Next|TASK-0706]]: the sidecar names the next worker. Python; new data.
5. [[TASK-0707-A-Finished-Agent-Fades-And-The-Next-Worker-Has-A-Dashed-Card|TASK-0707]]: the fade and the dashed card; FEAT-0167 proved and TST-0103 activated.

## Dependencies

- **Hard:** TASK-0703 needs FEAT-0166's [[TASK-0702-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page-And-Names-Whose-It-Is|TASK-0702]], because the context's first line replaces the band's trail. TASK-0703 also waits on Edwin's answer to FEAT-0167 open question 2 (run TST-0098 and TST-0099 on the band first, or retire them).
- **Soft:** TASK-0704 and TASK-0706 depend on nothing and can be built while TASK-0703 waits.

## Open questions

The two in FEAT-0167: more next-worker rules, and whether TST-0098 and TST-0099 are run before the band goes.

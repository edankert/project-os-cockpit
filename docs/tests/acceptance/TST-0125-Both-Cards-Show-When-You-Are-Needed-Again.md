---
type: "[[test]]"
id: TST-0125
aliases: ["TST-0125"]
title: "The worker card and the project card both show when you are needed again"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
scope: feature
level: acceptance
entrypoint: ""
command: ""
last_verified: ""
covers: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
issues: []
tasks: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]", "[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[project-os-dev#TST-0054-An-Agent-Says-When-It-Will-Need-You-Again-And-Keeps-The-Time-Current]]"]
area: ""
after: []
---

# Both cards show when you are needed again

## Setup

The cockpit runs a build with TASK-0848: rebuild it and restart it once. The project you use has the template sync that carries [[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]. Have a job ready that takes about ten minutes and leaves nothing running in the background.

## Steps

1. In a cockpit terminal, start Claude and give it the job.
2. Look at main's card in the workers section, and hover over the time.
3. Look at the project's card in the projects section.
4. Open another project and look at the first project's card again.
5. Wait until the turn ends.

## Expect

- Step 2: the card shows a line such as "Back ~14:40 (14:25–15:10)". Hovering says what might need you sooner and when the time was last revised.
- Step 3: the project's card shows the same time, "back ~14:40".
- Step 4: the time is still there.
- Step 5: neither card shows a time.

## Not this check

- That the order of the projects stays the same, and the "later than expected" text: the automated tests of TASK-0848.
- What the agent says in the terminal: project-os-dev TST-0054.

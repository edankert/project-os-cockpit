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
tasks: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]", "[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]", "[[TASK-0850-A-Running-Helper-Does-Not-Make-The-Cockpit-Say-You-Are-Needed]]", "[[TASK-0851-The-Cards-Lead-With-The-Time-Left-And-Never-Show-A-Time-That-Has-Passed]]", "[[TASK-0852-One-Line-Above-The-Projects-Says-How-Long-You-Are-Free]]", "[[TASK-0855-Both-Cards-Draw-The-Estimate-As-A-Time-Bar-With-A-Soft-End]]"]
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

The cockpit runs a build with TASK-0850, TASK-0851, TASK-0852 and TASK-0855: rebuild it and restart it once. The project you use has the template sync that carries [[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]. Have a job ready that takes about ten minutes, hands part of it to a sub-agent that runs in the background, and leaves no command running at the end.

## Steps

1. In a cockpit terminal, start Claude and give it the job.
2. Look at main's card in the workers section, and hover over the time.
3. Look at the project's card in the projects section.
4. Open another project and look at the first project's card again.
5. Look at the line above the projects, and hover over it.
6. Wait until main ends its turn while the sub-agent still runs.
7. Wait until the whole job is done.

## Expect

- Step 2: the card shows a line such as "Needs you in ~10 min · 14:40 (14:35–14:50)". Hovering says what might need you sooner and when the time was last revised.
- Step 3: the project's card shows the same time left, "~10 min".
- Steps 2 and 3: under the time on main's card a bar shows the time gone in blue, a striped end where the job could finish, and a thin mark at the expected time. The project's card has a small bar just before "~10 min", with a lighter end and no mark. The activity text is cut, not the bar or the time, also with the left pane at its narrowest.
- While the job runs, the blue part of both bars grows about every half minute. Past the striped end an amber part appears. When the agent moves the time later, the blue part steps back.
- Step 4: the time is still there.
- Step 5: the line reads "Free for ~10 min · <project> is next", and hovering lists the project with its time and range.
- Step 6: no macOS notification, the project's dot does not turn amber, and main's card reads "Working in the background".
- Step 7: one notification, the dot turns amber, and neither card shows a time or a bar.

## Not this check

- That the order of the projects stays the same, and the "any moment" and "min over" texts: the automated tests of TASK-0848 and TASK-0851.
- What the agent says in the terminal: project-os-dev TST-0054.

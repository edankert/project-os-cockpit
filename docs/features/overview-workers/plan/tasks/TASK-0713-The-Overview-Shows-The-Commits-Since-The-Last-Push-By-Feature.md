---
type: "[[task]]"
id: TASK-0713
aliases: ["TASK-0713"]
title: "The overview's centre ends with Since the last push: the count, the Push button that refuses a deploy remote, and one row per feature, and FEAT-0168's criteria are proved"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: ["[[TASK-0711-The-Overview-Shows-Where-The-Workers-Are]]", "[[TASK-0712-The-Sidecar-Groups-The-Commits-Since-The-Last-Push-By-Feature]]"]
blocks: []
related: []
tests: ["[[TST-0104-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"]
---

# The overview's centre ends with Since the last push: the count, the Push button that refuses a deploy remote, and one row per feature, and FEAT-0168's criteria are proved

The third centre section, and the close-out work for FEAT-0168.

## Definition of Done

- [ ] Since the last push: the count of commits not pushed and a Push button, then one row per feature with its ID, its number of commits and the latest commit's subject, then "no feature".
- [ ] The button calls the existing push in `ipc/git.ts`, which refuses a deploy remote; the refusal shows on the section. Nothing pushes without the click.
- [ ] Renderer tests: the rows from a fixture; the button refusing a deploy remote; nothing drawn when nothing is unpushed.
- [ ] Each of FEAT-0168's 10 criteria is ticked with its proof.
- [ ] The overview is looked at on this repository, on your-sudoku and on one repository without phases.
- [ ] TST-0104 is matched to what was built and moved from `draft` to `active`.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets the `shell.pages.overview` row completed, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Notes

- This takes over from FEAT-0164's TASK-0696, which is superseded.

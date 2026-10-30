---
type: "[[task]]"
id: TASK-0762
aliases: ["TASK-0762"]
title: "The bar's acceptance check is written, and walked in the restarted cockpit"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-30
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], FEAT-0172 acceptance; QUALITY.md verification gate"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "S"
due: ""
depends: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]", "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]", "[[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px]]", "[[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node]]", "[[TASK-0760-The-Status-Row-And-The-Review-Desk-Use-The-Five-Answers]]"]
blocks: []
related: []
tests: []
---

# The bar's acceptance check is written, and walked in the restarted cockpit

FEAT-0172 needs a manual acceptance check before it can be `done`. This task writes it and has Edwin walk it after a restart.

## Definition of Done
- [x] A TST note under `docs/tests/acceptance/` walks FEAT-0172's seven acceptance lines, one step each. Its ID is allocated by the main session, so that agents working in parallel do not take the same number. **Done:** [[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]], seven steps.
- [x] Each acceptance line in FEAT-0172 names the test or the step that proves it. **Done:** in TST-0114's Expect section, each step names its automated tests.
- [x] The TST note is moved from `draft` to `active` once the lines are proved by tests.
- [x] ~~Edwin walks it after a restart. TASK-0758's measurements at 700 px are checked in the same walk.~~ Not walked. Edwin closed FEAT-0172 without his walk on 2026-10-30 ('1 close'); TST-0106 to TST-0114 stay `active` for him to walk later.

## Files it touches
- `docs/tests/acceptance/TST-####-*.md` (new) and the FEAT-0172 note. No code.

---
type: "[[task]]"
id: TASK-0699
aliases: ["TASK-0699"]
title: "Needs you by phase is proved, the capability register updated and the change note written"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-27
source: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
parent: "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
effort: "S"
due: ""
depends: ["[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]", "[[TASK-0698-Needs-You-Is-Drawn-By-Phase]]", "[[TASK-0719-The-No-Phase-Line-Has-A-Review-Row-For-Open-Agent-Requests]]"]
blocks: []
related: []
tests: ["[[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
---

# Needs you by phase is proved and the register updated

Close-out work for FEAT-0165.

## Definition of Done

- [x] Each of FEAT-0165's 9 criteria is ticked with its proof. *Evidence:* FEAT-0165's Verification section, one numbered line per criterion naming its test, in the form FEAT-0166 used. Criterion 9 holds on the features page without a Planned line, and criterion 8's 7 has a different composition; both are stated there.
- [x] The capability register rows TASK-0697 and TASK-0698 updated still describe what was built. *Evidence:* `shell.nav.needs-you`, `api.read.obligations` and `shell.overview.phase-list` read against the code on 2026-10-27; each dated line is history, and the latest line on each row states today's behaviour, including TASK-0719's agent requests. No change was needed.
- [x] A change note naming ADR-0044 and the before and after badge counts from TASK-0697's measurement. *Evidence:* [[CHG-20261027-Needs-You-By-Phase-Is-Built]], with the before and after table for the four repositories TASK-0697 measured and this repo's 7 after TASK-0719.
- [x] TST-0101 matched to what was built and moved from `draft` to `active`. *Evidence:* TST-0101 is `active`. Its setup names TASK-0719 and the total of 7; step 1 expects the Review row and the Planned line's "2 waiting, not counted"; step 2 drops the condition on open question 1, which Edwin answered; step 3 expects REQ-0032 and REQ-0034 at the top of PHASE-029's group, since the features page has no Planned line; step 5 opens the review page. Step 4's expectation was checked on a scratch copy: the Features badge went from 0 to 2.
- [x] PHASE-045's exit criterion for DES-0017's build names FEAT-0165 as done, with evidence. *Evidence:* a dated line under the criterion. *(Amended 2026-10-27: the item asked for FEAT-0165 to be named as `done`. It cannot be yet: QUALITY.md's verification gate needs TST-0101 `passing`, which only Edwin's walk can give, and the independent review is owed. The line names it as built and says what it waits on.)*

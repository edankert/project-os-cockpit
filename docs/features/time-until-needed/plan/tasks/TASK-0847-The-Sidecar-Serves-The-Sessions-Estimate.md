---
type: "[[task]]"
id: TASK-0847
aliases: ["TASK-0847"]
title: "The sidecar reads the session's estimate and serves it on the session object"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"]
parent: "[[FEAT-0189-The-Cockpit-Shows-When-Each-Project-Will-Need-You-Again]]"
effort: "S"
due: ""
depends: ["[[project-os-dev#TASK-0239-An-Agent-States-And-Saves-When-It-Will-Need-You-Again]]"]
blocks: ["[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]"]
related: []
tests: ["[[TST-0126-The-Sidecar-Serves-Only-An-Estimate-It-Can-Trust]]"]
---

# The sidecar serves the session's estimate

The sidecar reads `.project-os/estimates/<session id>.json` and adds `estimate` to the session object on `/api/cockpit/state`. Both cards already draw from that object, so neither needs a new request.

## Definition of Done

- [x] The live session on `/api/cockpit/state` carries `estimate` with `back`, `earliest`, `latest`, `updated`, `may_need`, `finished` and `item`, or `null`.
- [x] It is `null` for a missing file, a damaged file, an unknown `format` or `version`, or a file whose `session` is another one. Unknown keys are ignored.
- [x] The session id is checked before it becomes part of a path, so no id reads a file outside the folder.
- [x] A revised file is served on the next read, without a restart. The sidecar never writes to `.project-os/`.
- [x] Python tests cover each point above and pass, and the change adds no failure to the Python suite. Amended 2026-12-29 from "the suite passes": 11 tests in `test_ledger_validator.py`, `test_review_stale.py` and `test_surface_orphan.py` still fail on local main until it takes in commit `845329df` (TASK-0846) from origin/main. Evidence: TST-0126; `test_estimates.py` with the desktop wrapper, 31 passed; [[CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again]], "Verification".

## Notes

- Decided 2026-12-29, after this note was written: when an agent ends its turn with something only Edwin can answer while helpers still run, it first runs `estimate.py --finish`, because he is needed now. A session in a second git worktree shows no estimate in this version. Only the main session estimates, never a sub-agent.
- `test_runs.py` reads the other files in `.project-os/` and is the pattern to follow.

## Outcome

Built on 2026-12-29. The new `estimates.py` reads the file, and `snapshot()` adds it to the live session. A new watcher publishes `cockpit:estimate` when a file changes, because the end of a turn finishes an estimate with no hook event. Only the live `session` carries `estimate`; `last_session` and `/api/cockpit/sessions` do not.

The full Python suite on 2026-12-29 had 2810 passed, 17 skipped and 14 failed. Three failures, in `test_fleet_validate.py`, came from the template sync commit and are fixed by TASK-0849. The other 11 are the ones named in the last box.

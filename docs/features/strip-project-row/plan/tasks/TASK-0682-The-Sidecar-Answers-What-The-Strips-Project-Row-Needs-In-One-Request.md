---
type: "[[task]]"
id: TASK-0682
aliases: ["TASK-0682"]
title: "The sidecar answers what the strip's project row needs in one request"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"]
parent: "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0683-The-Strip-Above-The-Terminal-Grows-A-Project-Row]]"]
related: ["[[TASK-0672-The-Sidecar-Answers-What-The-Line-Needs-In-One-Request]]", "[[TASK-0681-The-Tests-Page-Reads-The-Run-And-CI-Files-Watches-Them-And-Serves-The-Logs]]"]
tests: ["[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]"]
---

# The sidecar answers what the strip's project row needs in one request

**Waits for:** FEAT-0162 open question 3 for the final field list. The route, its guard and the needs-you, test and CI fields can be built on the recommended answer now.

## Definition of Done
- [x] `GET /api/cockpit/project-row` answers, in one request, every fact the project row shows, each already worded: the focus item (ID, status, phase), the validator's error and review-stale counts, this project's needs-you total, a test-run summary, a CI summary, and the routing hint.
- [x] Needs-you comes from the same function as `GET /api/cockpit/obligations`' `total` (`line_payload` / `badges_payload`), so the row and the badges never disagree.
- [x] The test-run and CI summaries come from `test_runs.run_payload` and `ci_payload`, and use the wording of `test-status.py --segment` for a running run. A run whose process has gone reads as stopped.
- [x] A field that cannot be read is absent or `null`, never 0. Any failure to build the answer returns 500.
- [x] The route is loopback only (`_require_loopback`), like `/api/cockpit/test-run`, because a test's last line can carry a secret.
- [x] Python tests cover each field, the loopback refusal, and a failure answering 500; removing the guard fails a test.

## Steps
- [x] Read `line_payload` in `src/project_os_cockpit/server.py` (TASK-0672) and `test_runs.py`; decide whether to extend the line payload or add a new function beside it, and keep the line route working while `/cockpit-needs` uses it.
- [x] Find where the routing hint can be read without running a shell hook on every request; if only `model-routing-hint.sh` knows it, cache its output on snapshot change, or leave the field out and say so in the feature note.
- [x] Check whether `tools/scripts/ci-status.py --wait` rewrites `.project-os/ci/latest.json` while it waits (it prints "waiting for CI" at line 399). Record the answer in FEAT-0162's Findings: it decides whether "waiting for CI" shows during a `--wait`, or only after project-os's plugin's next refresh.
- [x] Write the route, the tests, and the payload's shape in this note's Notes.

## Notes
- The other projects' count is not in this route: the sidecar knows only its own project. The renderer gets it from the main process (TASK-0683).
- No new background job: the sidecar does not run `ci-status.py` (FEAT-0162, "Not in this feature").
- **Done 2026-10-24, on the recommended answer to FEAT-0162 question 2.** If Edwin answers otherwise, this task reopens for the field list.
- **A new function beside the line's, not an extension of it.** `src/project_os_cockpit/project_row.py` builds the answer; `line_payload` and `/api/cockpit/line` are unchanged, because `/cockpit-needs` and the line still use them until TASK-0684.
- **The routing hint is read from project-os's own script**, `tools/adapters/claude-code/hooks/model-routing-hint.sh`, run again only when `SNAPSHOT.yaml`'s modification time or size changes (`RouteReader`). Its bracketed category maps to the same words as project-os's plugin's `ROUTES`; a test reads the plugin's table and fails if the two differ. A repo without the script has no route.
- **The validator's counts never run the validator.** `ValidationRunner.cached()` returns the last report or nothing, so the first request after the sidecar starts leaves the counts out rather than waiting seconds.
- **`ci-status.py --wait` does not rewrite the CI file while it waits** (lines 388–422: it polls `gh` and saves only after every run finished). Recorded in FEAT-0162's Findings.

**The answer's shape:**

```json
{
  "schema_version": 1,
  "focus": {"id": "TASK-0682", "status": "doing", "phase": "PHASE-046", "rel": "features/…/TASK-0682-….md", "text": "TASK-0682 doing · PHASE-046"},
  "validator": {"errors": 1, "review_stale": 12, "text": "1 validator error · 12 review-stale"},
  "needs_you": {"total": 10, "text": "10 need you"},
  "tests": {"state": "running", "live": true, "text": "tests 3/5 ✗1 ⏱1 ▶ TST-0004 12/60 8m"},
  "ci": {"state": "failed", "text": "CI ✗ link-check 65c6de9", "url": "https://github.com/…/runs/39244944509"},
  "route": "implement here"
}
```

That is a live reading of this repo on 2026-10-24 from a sidecar started on port 8899 with this change, except `tests`, which is the test fixture's. `focus`, `validator`, `tests`, `ci` and `route` are `null` when they cannot be read; `needs_you.text` is empty at zero.

## Verification

- `.venv/bin/python -m pytest tests/test_project_row.py tests/test_line_route.py tests/test_test_runs.py -q`: 48 passed, 2026-10-24.
- Removing the route's `_require_loopback` failed `test_another_machine_is_refused`; restored.


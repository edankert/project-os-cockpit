---
type: "[[change]]"
id: CHG-20261027-A-Decision-For-A-Planned-Phase-Stops-Counting-And-Commits-Not-Pushed-Leave-The-Badges
title: "A decision for a planned phase stops counting on the badges, each waiting row carries its phase, and commits not pushed leave the badges"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0697-The-Sidecar-Gives-Each-Owed-Decision-Its-Phase-And-Rests-A-Planned-Phases]]", "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]", "[[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]"]
commit: "0328283"
pr: ""
impacts: ["src/project_os_cockpit/obligations.py", "src/project_os_cockpit/cockpit.py"]
platforms: []
issues: []
features: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
---

# A decision for a planned phase stops counting, and commits not pushed leave the badges

## Summary

The red badges on the page buttons now count far less. On this repository they went from 57 to 5.

- **A decision for a phase nobody has started no longer counts.** That means a requirement to approve, a design to accept, an ADR to decide or a manual test to run, when every phase it belongs to is `planned` or `deferred`. It is still listed, in the page's Quiet group, with the reason "waiting for a later phase". When Edwin sets the phase to `active`, it counts again at the next refresh. This is [[ADR-0044-A-Decision-For-A-Planned-Phase-Waits|ADR-0044]].
- **Commits not pushed add nothing to any badge**, so the overview button loses its badge of 49. The overview's "Since the last push" section and the project card still say how many. This is [[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You|ADR-0045]].
- **Each waiting row now says which phase it belongs to**, so the left pane can draw it under that phase. [[TASK-0698]] does the drawing; nothing on screen moves yet apart from the counts.

## Impact

- **The badges** on every page button, the rail and the strip's "waiting on you" count: lower, as above.
- **The navigator**: a resting decision is shown as quiet in the tree, not owed, so the tree and the badge agree. The Intent page gains a Quiet group when an ADR or design rests; today that is ADR-0026.
- **`/api/cockpit/obligations`** gains three fields; `views`, `breakdown` and `total` keep their meaning and count only what counts.
  - `items`: every owed and resting row, with `view`, `verb`, `phases`, `group` (a phase ID, or `none` for "No phase"), `counted`, `resting` and, when resting, `reason`.
  - `resting`: `{view: {kind: n}}` for the resting rows.
  - `not_counted`: `{view: {kind: n}}` for commits not pushed or not deployed.
- **The landing payload** for the overview no longer has a Push group, and nor does the Home model's owed list built from it.
- **Capability register**: `shell.nav.needs-you` and `api.read.obligations` gain dated lines. Deck reads the same fields.

## The rule

1. **ADR-0028's rule runs first, unchanged.** A requirement or test whose feature is not being worked rests, "no feature in flight".
2. **Then ADR-0044's.** A decision of the four kinds above rests when every phase it belongs to is `planned` or `deferred`.
3. **A decision's phases** are found through its own `phase:`. Without one, the notes it names in `parent:`, `implements:`, `covers:` and the older `verifies:`, `features:` and `requirements:` are asked, up to three links away. A decision in two phases belongs to both, and counts if either is active.
4. **Its group** is where it will be drawn: its first planned phase when it rests, else its first active phase, else `none`. A decision whose phases are all closed counts under `none`, as do ADRs without a phase, triage issues and the standing documents.
5. **Triage never rests**, even when the issue names a phase.

The code is `rest_reason`, `phase_ids`, `phases_wait` and `phase_group` in `obligations.py`. The walk behind the badges and the navigator's row marker both call `rest_reason`, so the two cannot disagree.

## Two readings to know about

- **Commits not deployed are treated like commits not pushed.** ADR-0045 names commits not pushed. A commit waiting for a deploy remote is the same commit, and counting one kind but not the other would keep a red number on the overview for something that is not a decision.
- **"No upstream set" no longer counts.** When the branch tracks nothing, the sidecar cannot say how many commits are unpushed. That row is served in `not_counted` too, because the commits would not count even if their number were known. The overview's commits section still says "No upstream set".

## Measurement

Re-run on 2026-10-27 across the four repositories ADR-0044 measured, on this commit's code. "Before" is the old code on the same notes. The rows exclude standing documents.

| repository | before | after | counted, by group | resting, by group |
| --- | --- | --- | --- | --- |
| your-sudoku | 74 (68 commits) | 2 | none 2 (1 triage, 1 ADR without a phase) | PHASE-0015 planned: 4 waiting |
| project-os-cockpit | 57 (49 commits) | 5 | PHASE-045 active: 2; none 3 (triage) | PHASE-029 planned: 2 waiting; PHASE-033 planned: 1 waiting, 3 no feature in flight; none: 3 no feature in flight |
| your-trainer | 33 (20 commits) | 10 | PHASE-019 active: 2; none 8 (5 triage, 3 ADRs without a phase) | PHASE-999 planned: 3 waiting, 19 no feature in flight; PHASE-015, PHASE-018, PHASE-026 planned: 7 no feature in flight; none: 5 no feature in flight |
| your-health | 32 (15 commits) | 9 | PHASE-0008 active: 6; PHASE-0020 active: 1; none 2 (triage) | 8 waiting across PHASE-0010, 0013, 0015, 0021, 0022 and 0999, all planned; PHASE-0999: 2 no feature in flight |

**Planned against done phases.** ADR-0044's measurement could not tell the two apart. Today no counted decision in the four repositories sits only in closed phases. Every phase that rests a decision is `planned`, and none is `deferred`.

**This repository's total is 5, not 7.** DES-0017 counted Intent 2, Issues 3 and Tests 2 on 2026-10-26. Intent and Issues match. No manual test is owed today: TST-0102 and TST-0103 are acceptance checks at `active`, not `ready`. The old code on the notes as committed on 2026-10-26 (`beb8886`) finds no owed test either, so the two Tests rows cannot be reproduced from the record.

**your-health** has five requirements whose frontmatter does not parse (REQ-0017, 0020, 0024, 0025, 0026). They are left out of both columns, as they were before. This change did not cause it.

## Verification

- **Tests:** pytest 2389 passed, 16 skipped; desktop 267 passed.
  - `tests/test_decision_phases.py`, 9 tests on a built corpus, cover the planned, deferred, active, done and no-phase cases; two phases; an ADR with and without a phase; a note rested by both rules; triage naming a planned phase; the link depth; the badge total and served rows; the tree's marks; and the five verbs with no "walk".
- **Changed tests:**
  - The two publication tests in `tests/test_view_landings.py` and `test_an_unknown_publication_count_is_not_reported_as_zero` now assert the commits are served in `not_counted`, counted exactly and on no badge.
  - `test_no_document_appears_twice_on_the_intent_view` names the Quiet group as a second shortcut list, beside Needs you.
  - Four tests that needed an owed requirement or ADR from this repository's notes now use `owed_corpus`, which carries its own requirement in an active probe phase. This repository's two draft requirements now rest.
- **Mutations:** 17 mutations each failed a test. Among them: the phase test skipped, `planned` or `deferred` not waiting, any waiting phase enough, the two rules in the other order, triage resting, the link depth at 2 or 4, `covers` not followed, pushes or deploys counted again, the served rows dropped, and the tree ignoring the rule.

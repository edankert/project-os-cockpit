---
type: "[[test]]"
id: TST-0026
aliases: ["TST-0026"]
title: "The in-flight rule against the live fleet — the 64 to 31 claim is measured on the real corpus, and a repo with no phases routes correctly"
status: retired
kind: manual
covers: []
owner: user:edwin
created: 2026-08-16
updated: "2026-10-24"
phase: "[[PHASE-034-Three-Phases-And-Publication-Is-The-Third]]"
source: ["[[FEAT-0101]] acceptance criteria — the numbers are claims about twelve real repos"]
scope: system
level: system
entrypoint: "the discovered fleet under ~/Dev/repos"
command: ""
last_verified: "2026-08-16"
issues: []
tasks: ["[[TASK-0424-The-In-Flight-Predicate]]"]
artifacts: []
evidence: []
last_run: "2026-08-16T00:00Z"
adequacy: ""
mutation_score: ""
reviewed_by: ["model:claude-opus-5-5 (independent-reviewer, round 1, A)", "model:claude-opus-5-5 (independent-reviewer, round 1, B)"]
review_date: 2026-10-24
review_round: 1
review_verdict: changes-requested
review_response: "Retired: both reviewers found the walk was never recorded and steps 1-2 cannot be repeated. Step 4 reworded to match the build. FEAT-0101 and TASK-0424 moved from covers/tests to related; TST-0025 (CI) still verifies them."
review_response_date: 2026-10-24
related: ["[[FEAT-0101-Obligations-Route-By-The-State-Of-Their-Subject]]", "[[TST-0025-Obligation-Routing-Is-Per-Item-And-Complete]]", "[[ADR-0028-Work-Has-Three-Phases]]"]
---

# The in-flight rule against the live fleet

## Retired 2026-10-24 — a check of one build

This test compared the badge before and after one commit. That comparison happened once, in August, and steps 1 and 2 cannot be walked again as written. Both reviewers in the `## Review` section below found it was never recorded here, and that ADR-0033, `docs/references/TESTING-MODEL.md:179` and TASK-0491 already described it as a one-build check. Edwin chose to retire it on 2026-10-24 rather than re-walk it.

FEAT-0101 moved from this note's `covers:` to `related:`, and TASK-0424's `tests:` no longer lists it, because a retired test verifies nothing. What still verifies them is TST-0025, which CI runs (`tests/test_obligation_routing.py`). The August figures are in FEAT-0101's "Delivered" section. If the fleet-wide numbers need checking again, the review below records how reviewer A measured them on 2026-10-24.

**Retired, not deleted.** The steps below are the record of what this test was meant to check.

## Purpose

[[FEAT-0101]]'s central claim is a number: `your-trainer` goes from 64 owed to 31. That is a statement about a real corpus and cannot be verified by a fixture. This walks it.

Manual because the subject is twelve repositories on Edwin's disk whose contents change daily. Its value is the comparison, not a fixed expected number — a claim that has drifted is re-measured, not re-asserted.

## Steps

1. Record the baseline before the change: for `your-trainer`, the badge total and its breakdown by kind. Expect: 64 total — 26 requirement, 22 issue, 15 test, 1 unpushed commit.
2. Apply the change and re-read the same payload. Expect: 31 total — 3 requirement, 22 issue, 5 test, 1 unpushed commit.
3. Confirm the issue count is **identical** across steps 1 and 2. Expect: 22 both times — the rule must not touch triage.
4. Expand the suppressed rows. They sit in two places: the `Quiet · N` line under Features and the `Resting · no feature in flight` group under Tests. Expect: each one's stated count equals the rows it expands to, and the two together equal step 1's total minus step 2's. In August that was 33: 23 requirements and 10 tests.
5. Confirm every suppressed row is reachable in one click and shows its subject and that subject's status.
6. Read the same payload for each of the three repos with no `PHASE-*` notes — `edankert.com`, `obsidian-supernote-sync`, `project-os`. Expect: routing succeeds, no code path requires a phase, and no empty or invented phase label appears in the suppressed line.
7. Read it for the remaining repos and record each before/after total. Expect: no repo's total **rises**.
8. Confirm the badge, the landing page, the digest and the fleet card agree for `your-trainer` after the change. Expect: one number in four places.

## Notes

Step 7 is the phase's stated bar: *"it must not make the number bigger."* A repo whose total rises is a finding regardless of what else improved.

Step 8 exists because this feature touches the one property the registry was built to guarantee. Four surfaces read one walk, and per-item routing is precisely the kind of change that could give one of them a different answer without anything failing.

## Review

**Round 1, 2026-10-24: changes-requested.** The test was `passing` with no review, and the `[REVIEW]` check became an error on 2026-10-23. Two `independent-reviewer` sessions (A and B) worked from the same packet in clean contexts. Both are the same model as the author (`claude-opus-5-5`); independence here is the clean context (ADR-0013). The status moved from `passing` to `ready`, because no recorded walk covers all eight steps.

| # | Claim | Combined verdict | Evidence |
|---|---|---|---|
| 1 | Each of the eight steps has a recorded result with evidence | refuted | Both. This note never recorded a result: it was created at `passing` in 89c5efb, with `evidence: []` and a placeholder `last_run`. FEAT-0101's "Delivered" section records steps 1–3 (64 → 31; requirements 26 → 3, tests 15 → 5, issues 22 → 22). Step 5 is recorded for one line only, and step 6 only as "walked against all three". Steps 7 and 8 have no result anywhere. |
| 2 | The results support `passing` | refuted | Both, following from claim 1. A also found step 4 contradicted the build: it expected one line of 33 rows, and the build shows two places (23 + 10). Step 4 is reworded above to match CHG-20260816. |
| 3 | Steps 3 and 6 still hold in the current code | holds | Both ran the obligation walk live against the fleet. Issue counts are unchanged in every repo, because `SUBJECT_FIELDS` (`obligations.py:776`) names only `requirement` and `test`. The three repos without phases route without error and show no phase label, though none of them has a suppressed row, so the label check proves little. |
| 4 | Eligible for `passing`, not an acceptance test | holds under STATUSES.md, contested by its history | Both. It is `level: system` with no `command:`, which STATUSES.md lets hold `passing`. But ADR-0033 (superseded), `docs/references/TESTING-MODEL.md:179` and TASK-0491 call it a one-build ("Tier 3") check. |

Other findings, from the two reports:

- Steps 1 and 2 compare the badge before and after one commit, so they cannot be walked again as written. Reviewer A measured the same comparison today by forcing `subject_is_in_flight` to `True`: `your-trainer` reads 52 before and 19 after, with 33 suppressed.
- The rule changed twice after 2026-08-16 while this note stayed `passing`: the `covers:` rename briefly switched quieting off for every test (`obligations.py:777-786`), and ISS-0202 added the rule that a requirement of a feature at rest also rests. A review caught the first, not this test.
- TASK-0424 is `done` with its "Measured on the live fleet, recorded in TST-0026" box unticked. That box is accurate: the measurement was never recorded here.

**Outcome:** retired on 2026-10-24 (see the top of this note). Step 4 was reworded before the decision, so the record matches what was built.

---
type: "[[change]]"
id: CHG-20261027-Needs-You-By-Phase-Is-Built
title: "Needs you by phase is built: the badges count only decisions for phases being worked on, and every waiting item is drawn under its phase"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0699-Needs-You-By-Phase-Is-Proved-And-The-Register-Updated]]", "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]", "[[ADR-0044-A-Decision-For-A-Planned-Phase-Waits]]"]
commit: "75f7e9d"
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-A-Decision-For-A-Planned-Phase-Stops-Counting-And-Commits-Not-Pushed-Leave-The-Badges]]", "[[CHG-20261027-What-Waits-On-You-Sits-Under-Its-Phase]]", "[[CHG-20261027-The-Open-Agent-Requests-Wait-On-You-Under-No-Phase]]", "[[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You]]"]
---

# Needs you by phase is built

## Summary

FEAT-0165 is built. The red badges now count only what Edwin can act on in a phase that is being worked on, and the left pane shows each waiting item under its phase. It changes no code itself; it gathers the three changes that did, for one reader who wants the whole feature.

What Edwin sees after restarting the app:

- **The badges are far lower.** On this repo they went from 57 to 7.
- **On the overview**, each active phase lists its waiting items: a red verb, the note's ID in its type's colour, and its title. A "No phase" line follows, with triage issues, ADRs without a phase, and one "Review · N agent requests" row for the review ledger. The folded Planned line says "2 waiting, not counted" in grey.
- **On the features page**, each waiting item sits at the top of its phase's group.

## The rules

- **A decision for a planned phase waits** ([[ADR-0044-A-Decision-For-A-Planned-Phase-Waits|ADR-0044]]). A requirement to approve, a design to accept, an ADR to decide or a manual test to run rests when every phase it belongs to is `planned` or `deferred`. It is drawn in grey and counts nowhere. When its phase is set to `active` it counts again at the next refresh.
- **Commits not pushed are not waiting on you** ([[ADR-0045-Commits-Not-Pushed-Do-Not-Count-As-Waiting-On-You|ADR-0045]]). The overview's commits section and the project card still say how many.
- **ADR-0028's rule runs first, unchanged.** A requirement or test whose feature is not being worked rests, "no feature in flight", and stays in its page's Quiet group.
- **An open agent request counts**, on the overview, under No phase. These are the proposals and questions agents leave in the review ledger.

## Before and after

TASK-0697 measured four repositories on 2026-10-27, on the same notes, with the old code and the new. TASK-0719 then added the agent requests, which only this repo had open.

| repository | before | after TASK-0697 | after TASK-0719 |
| --- | --- | --- | --- |
| project-os-cockpit | 57 (49 of them commits) | 5 | 7: Intent 2, Issues 3, overview 2 agent requests |
| your-sudoku | 74 (68 commits) | 2 | 2 |
| your-trainer | 33 (20 commits) | 10 | 10 |
| your-health | 32 (15 commits) | 9 | 9 |

The other three repositories' "after TASK-0719" column assumes no open entries in their review ledgers; it was not re-measured. The breakdown by group is in [[CHG-20261027-A-Decision-For-A-Planned-Phase-Stops-Counting-And-Commits-Not-Pushed-Leave-The-Badges]].

## What is left

- **Edwin walks [[TST-0101-Needs-You-Says-Which-Phase-A-Decision-Is-For|TST-0101]]**, now `active`, after restarting the app.
- **The independent review** of FEAT-0165. The feature goes to `done` after both.
- **Open question 2** on FEAT-0165 is unanswered: only the features page draws its waiting rows under each phase, and every other page keeps its leading Needs you group.

## Verification

FEAT-0165's Verification section proves each of its nine criteria. The tests are in the three change notes this one gathers: pytest 2401 passed, 16 skipped; desktop 287 passed; 57 mutations across the three tasks, each failing a test.

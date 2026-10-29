---
type: "[[task]]"
id: TASK-0796
aliases: ["TASK-0796"]
title: "What the second review noticed is fixed: the search for a step stays inside the Steps section under test, and the notes say where an issue that no longer applies is named"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Round-two review of FEAT-0175 by two clean-context reviewers, 2026-10-29"]
parent: "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
effort: "S"
due: ""
depends: ["[[TASK-0793-The-Reviews-Findings-Are-Fixed]]"]
blocks: []
related: []
tests: ["[[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger]]"]
---

# What the second review noticed is fixed: the search for a step stays inside the Steps section under test, and the notes say where an issue that no longer applies is named

The second review approved FEAT-0175 and noticed two things. Each is fixed here.

## Definition of Done
- [x] 1. **Two breaks of the Steps-section search now fail a test.** `barChecksRegion` finds where a test note's steps are, so a step is highlighted there and not at an earlier mention. Two breaks of it left the tests green: the section running on past the next heading of the same level, and an empty Steps section no longer falling back to searching the whole note. A node test now fails under each.
- [x] 2. **The notes say where Edwin sees an issue that no longer applies.** FEAT-0175's Review table row 5 and TASK-0793 item 5 said the bar's last card names such an issue. The sentence is in the card's answer text, which is written into the test note's Decision record and sent to the session that asked. Both now say that.

## Files it touches
- `desktop/tests/bar-checks.test.mjs`.
- The FEAT-0175 note's Review table and TASK-0793's item 5.

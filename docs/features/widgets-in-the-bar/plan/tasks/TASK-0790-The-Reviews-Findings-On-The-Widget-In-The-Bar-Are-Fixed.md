---
type: "[[task]]"
id: TASK-0790
aliases: ["TASK-0790"]
title: "The review's findings on the widget in the bar are fixed"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["Two clean-context reviewers of commit 6c15fde, 2026-10-29"]
parent: "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
effort: "S"
due: ""
depends: ["[[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It]]"]
blocks: []
related: ["[[ADR-0046-A-Framed-Widget-May-Only-Propose-An-Answer]]"]
tests: ["[[TST-0111-A-Widget-In-The-Bar-Only-Proposes-And-Send-Sends-It]]"]
---

# The review's findings on the widget in the bar are fixed

Two reviewers read FEAT-0176 and agreed the five criteria hold. They found one key that did nothing, one flash on every note change, and some tests and notes that said less than they should.

## Definition of Done
- [x] 1. The `a` key sends a settled proposal exactly as clicking Send does, and does nothing while no proposal is settled. The node test fails without the fix.
- [x] 2. A repaint of the bar for the same widget card keeps the same frame element; a different card replaces it. Node tests for both.
- [x] 3. A widget message is ignored while the draft belongs to another card. A node test fails without that check. The prompt check stays, with a comment saying no frame is drawn while a prompt shows.
- [x] 4. `cockpit ask --widget` is covered end to end: `tests/test_cli_ask.py::test_ask_with_a_widget_files_a_widget_card_framing_the_page` is the proof; recorded in the feature note.
- [x] 5. The Electron test's docstring and the feature note say which check stops which probe, and name `tests/test_write_origin.py` as the Origin check's proof.
- [x] 6. The feature note's Known limits record the Origin-less local answer and the frame that navigates itself.
- [x] 7. The Electron test is linked in the feature note's Verification section; TST-0111 is not marked.

---
type: "[[change]]"
id: CHG-20261029-U-The-Review-Of-FEAT-0174-Is-Answered
title: "An edit that only cuts words now closes its card, and the bar no longer offers an answer that fails"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0792-The-Reviews-Findings-Are-Fixed]]"]
commit: "6ebc456"
pr: ""
impacts: ["src/project_os_cockpit/card_edit.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/bar-item.ts", "desktop/src/renderer/bar-design.ts", "desktop/src/renderer/renderer.css"]
platforms: []
issues: []
features: ["[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TST-0109-A-Proposed-Edit-A-Whole-Item-And-A-Design-Round-Are-Judged-From-The-Bar]]"]
---

# The review of FEAT-0174 is answered

## Summary

An accepted edit that only removes words, such as dropping a full stop, now closes its card once the agent has made the change. Before, the card waited for ever with only Later offered. Three smaller faults the review found are fixed too.

## What changed

- **A cut edit closes.** The card now records how often the old text was in the note when it was filed, as well as the new text. It closes when the old text is gone and the new text is still there. Cards filed before this change keep working.
- **A deleted note withdraws its waiting edit.** The sidecar used to ignore a deleted note, so the card never heard. Now the card is withdrawn and its state reads `note-gone`. A note that an editor saved by deleting and renaming is readable again and is left alone.
- **No Accept that always fails.** On an item whose only moves are the card's own options (no forward move), the bar offers Accept only after one is picked, and says so. The server refused Accept without a pick.
- **Commenting does not choose a board.** In a design round each board has its own button, which chooses it, and a Comment button, which pins a comment. Pressing the chosen board's number keeps it chosen. Before, commenting chose the board and the number key un-chose it, so Send could refuse "Send needs a chosen board".
- **Docs.** FEAT-0174's criteria 4 and 6 now say what was built, with the old wording struck. TST-0109 has a step for a cut edit and a clearer step 4 and step 6. The feature has a Review section and a Verification section.

## Capability register

Adds a row for the withdrawn state and the Comment button; the main session applies it (see the task report).

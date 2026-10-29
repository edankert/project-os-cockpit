---
type: "[[change]]"
id: CHG-20261029-N-An-Answered-Cards-Highlight-Leaves-The-Note-And-The-Next-Read-Sees-The-Answer
title: "An answered card's highlight leaves the note when no card follows, and the request right after an answer sees what the answer wrote"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]", "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]"]
commit: "f8cf278"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "src/project_os_cockpit/server.py"]
platforms: []
issues: []
features: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[ISS-0264]]"]
---

# An answered card's highlight leaves the note, and the next read sees the answer

**What Edwin sees.** After he answers the last card in the bar, the passage it was about is no longer highlighted in the note. Before, the highlight stayed until the note was drawn again. And the note's status row shows the status an answer set as soon as the answer is sent, rather than one step late.

**What changed.**
- `barMarkPassage` clears the bar's marks before it looks for a card, and `refreshBarCards` calls it when no card is left.
- `POST /api/cockpit/cards/answer` re-reads the card's note before it answers, as the other write routes have since [[ISS-0264]].

Both were found by the agents that built FEAT-0175 and FEAT-0177 on top of the bar.

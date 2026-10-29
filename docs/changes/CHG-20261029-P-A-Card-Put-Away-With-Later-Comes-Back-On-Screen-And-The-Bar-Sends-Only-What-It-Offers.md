---
type: "[[change]]"
id: CHG-20261029-P-A-Card-Put-Away-With-Later-Comes-Back-On-Screen-And-The-Bar-Sends-Only-What-It-Offers
title: "A card put away with Later comes back on screen by itself, the bar's keys send only the answers it offers, and a permission prompt says why and what the session is on"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0787-The-Reviews-Findings-Are-Fixed]]"]
commit: "e84ea2d"
pr: ""
impacts: ["src/project_os_cockpit/cards.py", "src/project_os_cockpit/server.py", "desktop/src/renderer/answer-bar.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", ".cockpit/cards.json"]
platforms: []
issues: []
features: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
---

# A card put away with Later comes back on screen, and the bar sends only what it offers

**What Edwin sees.** A card he put away with Later now reappears in the bar by itself when a Claude session in the project finishes a turn, or an hour later. Before, it reappeared only when something else made the bar look again, such as a note being saved. On a card with several questions, Later and Decline now work before every question has an answer, and the keys for the disabled answers do nothing instead of showing a server error. A permission prompt in the bar now shows Claude's own line on why it wants to run the command, when it gave one, and the ticket the session is working on.

**What changed.**
- When a session's turn ends (its Stop hook), the sidecar sends the bar a `cockpit:card` event for each card that the pause brings back.
- `GET /api/cockpit/cards` now says when the next card put away with Later comes back by the clock (`next_due`). The bar sets one timer to that moment.
- The time of the last pause is kept in `.cockpit/cards.json` beside the cards, so a sidecar restart does not forget it. The file is now `{"cards": [...], "last_pause": "..."}`; a file in the old shape, a bare list of cards, still loads.
- `POST /api/cockpit/cards/answer` takes Later and Decline on a card with several questions without an answer to each.
- The bar's drawing and its keys read one rule for which answers can be sent (`barAnswerEnabled`, `barOffered`).
- The passage highlight now marks the right characters when the note's text has runs of spaces or line breaks before or inside the quote (`barQuoteSpans`).
- An agent that files the same question again while its card is put away with Later brings the card back.
- `CardStore.file` loads the card kinds before checking the kind, so code that files a card directly can use any registered kind.
- A permission prompt in the bar shows "Why, in Claude's words: …" from the call's `description`, and "Working on <ID> <title>" from the session's Now item. It does not show what Claude said before the call: no record the cockpit reads carries it (FEAT-0172, Known limits).

All of it fixes what two reviewers found in FEAT-0172's first three commits; the feature note's Review section has the table.

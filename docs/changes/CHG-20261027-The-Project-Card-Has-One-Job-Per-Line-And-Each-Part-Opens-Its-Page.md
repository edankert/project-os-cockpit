---
type: "[[change]]"
id: CHG-20261027-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page
title: "The project card has one job per line, and each part of it opens its own page"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0737-The-Project-Card-Has-One-Job-Per-Line-And-Each-Part-Opens-Its-Page]]"]
commit: "6c75e0e"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/project-health.ts", "desktop/src/renderer/worker-cards.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-Projects-Are-Ordered-By-Their-Last-Change]]"]
---

# The project card has one job per line, and each part opens its page

## Summary

Each part of a project card in the Projects panel now opens the page for that part. The card is also laid out with one job per line, so the words you act on are no longer the ones cut off. Edwin asked for a review of the cards' spacing, and then for every part to go to its page.

What each part opens:

| Part | Opens |
|---|---|
| The card itself | as before: the overview, the terminal for a waiting session, History for unpushed work |
| main | the terminal, with main selected in the right pane |
| An agent, such as the planner | the overview, with that agent's card selected, so the right pane shows its note |
| The cost | the session's page, which shows its cost |
| CI, tests | the Tests page, which shows the latest test run and CI run |
| Not committed, not pushed | History, which shows both and the push |
| Since you looked | History, as before |

A part of another project's card opens that project first. "restart" has no page; on hover it says to restart the cockpit.

The lines:

1. The name and the workers' cost. The ✕ shows on hover, over the cost, instead of taking a column on every card.
2. Each worker on a line of its own: its dot in its colour and a few words, such as "main running a command" or "planner reading FEAT-0169". A remembered session adds "seen 25 min ago". With no workers and no live session, there is no line 2; "no agent yet" is gone.
3. CI and tests on the left, git on the right. A failed run reads "✕ CI · 2 d", with the workflows on hover. Git reads "3 not committed" and "112 not pushed", the verb still from the remote. When they do not fit, git moves under, whole.
4. Since you looked, with what needs you first: "2 need you · 14 status changes · since 1d ago".

The dot left of the name now shows only the live session's state: blue working, amber waiting, red needs you. It is empty otherwise; it no longer turns teal for a record card or red for unpushed work. "Not pushed" is amber like "not committed"; red is kept for failures.

## Risk scan

None applies: no dependency, file, variable or contract.

## Verification

- `desktop/tests/project-cards.test.mjs`: the lines; each part's page, in its own project; restart and a cost with no session open nothing; the since-line's order.
- `desktop/tests/project-health.test.mjs`: the short words and their long forms; CI's age; each worker's key, colour and words.
- `desktop/tests/worker-cards.test.mjs`: an agent picked on a card is selected when its project's cards arrive, and only then.
- Live harness at the panel's real width with five cards: nothing a person acts on is cut, and each click reached its page.
- 25 mutations each fail a test. Desktop 351 passed.

---
type: "[[change]]"
id: CHG-20261027-The-Projects-Panel-Shows-Each-Projects-Workers-And-Health
title: "The panel at the bottom of the left pane becomes Projects: prompts name their worker and wait, and each project card shows its workers, cost, since-line and health line"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0715-Each-Project-Card-Shows-Its-Workers-Since-Line-And-Health]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "38139d8"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts", "desktop/src/renderer/project-health.ts", "desktop/src/renderer/renderer.css", "src/project_os_cockpit/project_row.py", "desktop/src/ipc/project-facts.ts"]
platforms: []
issues: []
features: ["[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261027-The-Shell-Gathers-Each-Projects-Health-Line-And-Workers]]", "[[CHG-20261027-The-Since-You-Looked-Digest-Moves-To-The-History-Page]]"]
---

# The projects panel shows each project's workers and health

## Summary

The panel at the bottom of the left pane is now headed **Projects**, not "Needs you". It draws DES-0017 plate 1's projects panel from the facts [[TASK-0714]] gathered.

**Permission prompts still come first**, from every project. Each now reads in DES-0017's order:

- "planner wants to run", with how long it has waited, "40 s";
- the project's name;
- the command, whole;
- the session line with FEAT-0159's Approve · Deny.

The worker is named as its worker card names it: `main`, or the agent's kind. An agent the session has not listed yet is "a subagent".

**Then one card per project, in four lines:**

1. The name, a dot per working worker in its colour, and the workers' total cost, "$47.25".
2. The workers' summary, "3 workers · planner waiting for your permission". A project with no workers keeps today's agent line, "Codex · turn finished — review · 6m" or "idle · 2h".
3. The since-line. **Clicking it opens that project's History**, where the Since you looked digest and Caught up now are (Edwin's answer (b) to FEAT-0168 question 1).
4. The health line: "✕ CI link-check · 1 d", "✓ tests 44/44", "2 not committed", "3 commits not pushed", "↻ restart to update".

A failed CI run gives the card a red left edge. The open project's card has a blue outline, and it reads the session the right pane reads, so its dots and cost match the worker cards. "N finished today · sessions ›" stays under the cards.

## Which projects get a card

A project gets a card on today's terms: an agent waiting, the record owing something, or work not committed or not pushed. Two reasons are new: **a worker at work**, and **a failed CI run**. A quiet project whose CI is green gets no card, so the panel does not list all twelve repositories.

DES-0017 says "one card per project" without saying whether a project with nothing to say gets one. This is my reading, not a decision of Edwin's: the plate shows three cards across the fleet, and the ✕ "lasts until something changes", which only makes sense for cards that come and go.

## The ✕

The ✕ is today's dismiss, which lasts until something on the card changes. That now includes a worker starting or stopping, and a CI, test-run or restart glyph changing. It does not include a running test's percentage moving, which would bring a dismissed card back every 15 seconds.

## The health line says git in the card's own words

The git counts on the health line come from `publicationText` and `uncommittedText`, which moved from `renderer.ts` to `project-health.ts`. [[TASK-0714]]'s first cut had its own "25 not pushed", a second wording of the same count, and it dropped the "No upstream set" sentence for a count nobody can take. `test_fleet_git.py` now reads `publicationText` from its new file.

The glyph field on the health facts is named `glyph`, not `mark`. In this codebase `mark` is an acceptance mark, and `test_no_surface_renders_a_raw_mark_unbracketed_either` rightly refused a template that printed one. The rename runs from `project_row.health_fact` through `ipc/project-facts.ts` to the renderer; the register's `api.read.project-row` line says `{state, glyph, text, bad}`.

## Impact

- **Renderer**: `buildAttentionRow`, `buildApprovalRow`, `attentionEntries`, `attentionFingerprint` and `paintAttention` in `renderer.ts`; new `cardRow` and `cardHealth`; `drawWorkerCards` repaints the panel when the open project's workers, cost or summary change. In `project-health.ts`: `projectEarnsCard`, `projectHealthKey`, `approvalWorker`, `approvalHeadline` and `waitedText`.
- **Styles**: the four lines, the dots, the red edge and the blue outline; the old git line's rules are gone.
- **Capability register**: `shell.projects.panel` is new and `shell.agents.attention` is retired into it, with a log line.

## Verification

- **Tests:** desktop 318 passed; pytest 2403 passed, 17 skipped.
  - `desktop/tests/project-cards.test.mjs`, 6 tests, runs the built `paintAttention`, `buildAttentionRow`, `buildApprovalRow`, `cardRow`, `attentionFingerprint` and `attentionEntries` against a fake DOM. It covers prompts first with worker, wait and project; the heading; finished today; the four lines; no dots, cost or health for what is unknown; the since-line opening History without opening the card's place; the red edge and the blue outline; the open project's session; which projects get a card; and the ✕.
  - `desktop/tests/project-health.test.mjs` now expects `publicationText`'s words, including the unknown count.
- **Mutations:** 29 mutations each failed a test. Among them: the old heading, cards before prompts, the prompt without its project or wait, no red edge, every card outlined, dots without colour, the summary ignored, the since-line opening the overview or reaching the card, a CI failure not earning a card, every project getting a card, two cards for one project, and the ✕ keyed on texts.
- **Not covered by a test:** the repaint in `drawWorkerCards` when the open project's workers change.
- **Looked at:** the live harness, in a separate Electron instance, with this repository's sidecar. The open project's card showed its real CI and test facts ("✕ CI link-check · 1 d", "✓ tests 44/44"), and a second project was fed workers, red CI and a held prompt. The panel drew the prompt first, the second card with three dots, "$47.25" and its health line, and the open card with the blue outline and the red edge.

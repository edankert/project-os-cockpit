---
type: "[[change]]"
id: CHG-20261029-Z-The-Quiet-Bar-Counts-What-Still-Waits-And-A-Cards-Note-Opens-At-Its-Passage
title: "The quiet bar offers its count buttons as soon as the overview's rows arrive and no longer counts rows answered from the bar, and a card's note opens scrolled to its passage"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0798-The-Quiet-Bar-Counts-What-Still-Waits]]", "[[TASK-0799-A-Cards-Note-Opens-Scrolled-To-Its-Passage]]"]
commit: "219a86d"
pr: ""
impacts: ["desktop/src/renderer/renderer.ts"]
platforms: []
issues: []
features: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TST-0114-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]", "[[TST-0112-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"]
---

# The quiet bar counts what still waits, and a card's note opens at its passage

**What Edwin sees.** When the cockpit opens on a project with items waiting, the quiet bar offers its count buttons ("Triage 3", "Sit through all 4") straight away. Before, it said only "Nothing waits on you" until a card was filed or answered. After he answers a row from the bar, its count button no longer counts it. Before, the bar could read "Nothing waits on you" beside "Triage 3 / Decide 1 / Accept 2" at the end of a sitting. And a card's note opens with the quoted sentence in view; before, the sentence was highlighted but the note stayed at its top.

**What changed.**
- `refreshObligationBadges` draws the bar again when the overview's rows change and the bar is quiet ([[TASK-0798-The-Quiet-Bar-Counts-What-Still-Waits|TASK-0798]]).
- `paintBar` counts the quiet bar's buttons from `phaseListVisible`, the rows the left pane draws, as "Sit through all N" already did (TASK-0798).
- `applyScrollTarget` scrolls to the bar's passage mark when the note it just rendered holds one, instead of setting the top. A fragment, a held position and a step back through history still win ([[TASK-0799-A-Cards-Note-Opens-Scrolled-To-Its-Passage|TASK-0799]]).

An agent found all three walking TST-0114 and TST-0112 in the live harness on 2026-10-29. The top bar's badges also stay stale after an answer from the bar; that is reported in TST-0112's pre-walk section and not changed here.

No capability is added or changed, so `docs/reference/cockpit-capability-register.md` is not touched: each fix makes the bar do what FEAT-0172 already promised.

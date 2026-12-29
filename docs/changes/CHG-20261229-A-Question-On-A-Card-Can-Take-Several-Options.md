---
type: "[[change]]"
id: CHG-20261229-A-Question-On-A-Card-Can-Take-Several-Options
title: "A question on a card can take several options, and the record names each one you ticked"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/cards.py","src/project_os_cockpit/cli.py","src/project_os_cockpit/server.py","desktop/src/renderer/answer-bar.ts","desktop/src/renderer/renderer.ts","desktop/src/renderer/overview-queue.ts","desktop/src/renderer/renderer.css","desktop/plugin/claude-code/hooks/register.ts","tools/instructions/COCKPIT.md","tools/skills/cockpit-driving/SKILL.md","LLM_BRIEF.md"]
platforms: []
issues: []
features: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]","[[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One]]","[[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options]]","[[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks]]","[[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold]]","[[TASK-0860-The-Register-The-Change-Note-And-A-Look-At-The-Real-Bar]]","[[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label]]","[[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those]]","[[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar]]"]
---

# A question on a card can take several options

## Summary

When a question allows several options, the bar above the terminal now shows a tick box for each one. The note and the agent get exactly the ones you ticked. Before, the bar took one option and added "(any number may be chosen)" to the question.

## What changed

- **The bar.** A click or a digit key ticks and unticks. Accept sends the ticked options and stays off until the question has a tick or a note. A question that takes one option looks and works as before.
- **Claude Code's question dialog.** A dialog question that allows several options becomes such a card.
- **`cockpit ask`.** `--several`, or `"several": true` on a question in `--json`, asks for ticks (2 to 9 options). `--wanted "a date"` records what you wanted to ask and the card could not hold, up to 200 characters. The bar and the note do not show it.
- **The card and the answer.** A card or a part gains `several`, and a card gains `wanted`. An answer to a several-option question carries `options` (numbers, rising) and `option` is null. The sidecar refuses a card or an answer that does not fit these rules.
- **The record.** The line reads, for example, "Accept — options 1, 3: CSV, PDF".
- **Names.** Each ticked option is named whole. A dialog card carries the dialog's own labels in `labels`, beside `options`, so "Python: 3.11" and "Python: 3.12" are not both recorded as "Python". Without `labels`, when two options would get the same name, all options of the question are named by their full text. The bar uses the same names.
- **Asking again.** A question asked again in the same session with other options, or with `several` changed, replaces the waiting card. The first card is withdrawn with the reason "asked again".
- **Option numbers.** `true` and `1.7` are refused, where they were read as 1.

## What you may notice

- Nothing changes until the cockpit is restarted. A Claude session that is already running keeps the old plugin until it is restarted too.
- Cards filed before the restart stay as they were filed, with one option.

## Impact

No surface note covers the answer bar.

- **The bar above the terminal:** a question that allows several options has tick boxes, and its key hint reads "tick, any number".
- **Acceptance checks:** TST-0115 watches the same card with questions that take one option, so no invalidation event is recorded.

## Verification

The counts are in FEAT-0190, "Verification". Edwin's check [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]] passed on 2026-12-29. The independent review asked for changes in its first round and approved them in its second, the same day.

## Documentation Coverage (All Types Considered)

- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: new
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [x] Edwin restarts the cockpit and runs TST-0130.
- [x] The second round of the independent review of FEAT-0190: approved on 2026-12-29.
- [ ] Propose the two sentences in TASK-0859 to project-os.

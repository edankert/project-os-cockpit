---
type: "[[task]]"
id: TASK-0860
aliases: ["TASK-0860"]
title: "The register, the change note and a look at the real bar"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]", "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"]
parent: "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
effort: "S"
due: ""
depends: ["[[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One]]", "[[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options]]", "[[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks]]", "[[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold]]"]
blocks: []
related: []
tests: ["[[TST-0131-The-Card-Store-And-Cockpit-Ask-Take-Several-Options]]", "[[TST-0132-The-Bar-Ticks-Several-Options-By-Mouse-And-By-Keyboard]]", "[[TST-0133-The-Question-Dialogs-Multi-Select-Reaches-The-Card]]"]
---

# The register, the change note and a look at the real bar

The change is recorded, the capability register says what the cockpit can now do, and an agent has looked at the drawn card. After this only Edwin's check is left.

## Definition of Done

- [x] `docs/changes/CHG-<date>-<name>.md` says what Edwin notices, and names the new fields and flags.
- [x] **In the same commit**, `docs/reference/cockpit-capability-register.md` has the new capability in the rows `cli.ask`, `shell.agents.claude-plugin` and `shell.agents.cards`, and a dated line in its change list. The `shell.agents.cards` row says that another reader of the cards, such as Deck, must read `several` and send `options`.
- [x] An agent files three cards in a harness with its own sidecar and a copy of `docs/`: one question with several options, two questions with one of each kind, and one with nine long options. It looks at each at a wide and a narrow width, ticks by mouse and by key, and sends. Its findings are in [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]] under "Agent pre-walk". They are not a mark.
- [x] The full Python, desktop and plugin suites pass, and the counts are in the feature's Verification section.
- [x] [[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar|DES-0019]]'s section "What would be built after a decision" says that option 2 is built.
- [x] The independent review of [[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] is done, or the feature says that it is owed.

## Steps

- [x] Follow `tools/skills/close-out/SKILL.md` and `tools/skills/change-note/SKILL.md`.
- [x] Do not restart Edwin's running cockpit. Tell him a restart is needed before [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]].

## Acceptance checks reopened

None beyond [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]], which is new.

## Notes

- The feature stays open until Edwin has walked [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]]. That check names the feature and no task, so it holds no task open.

## Outcome

Done on 2026-12-29. The change note is [[CHG-20261229-A-Question-On-A-Card-Can-Take-Several-Options]], and the register has the three rows and the dated line. The look at the real bar is in TST-0130 under "Agent pre-walk". It found no defect in this feature's code. It saw two older things, listed there: "⌘⏎ accept" does nothing outside a text box, and the bar is cramped in the smallest window.

The independent review is owed; FEAT-0190 says so.

---
type: "[[feature]]"
id: FEAT-0184
aliases: ["FEAT-0184"]
title: "Every question on a card has a note box under it, and the bar shows the questions by name, their options in full, and what the agent will receive"
status: doing
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source:
  - "Edwin 2026-11-20, verbatim: 'Build it all, starting with the note box'"
  - "Edwin 2026-11-20, in the bar on card b25f0d984cd1 (recorded in FEAT-0173's Decision record): Accept, option 1, 'Build it all: first the note box with the two fixes, then the new layout and the quiet bar'"
  - "The redesign Edwin accepted: https://claude.ai/artifact/XJaH2tERgYd2VJGahAkPgd"
  - "Man on spacehopper card 8a1c5f5ecccd (TASK-0037 there): four questions whose options say 'say in the note field', which the bar gives no way to do"
goal: "When an agent asks several questions on one card, Edwin can add his own words under each question, and an option that asks for a note gets one. The bar shows each question by its short name, each option as its label and its description in full, and the exact text the agent will receive before he sends it. When nothing waits, the bar says what the session is working on and what waits elsewhere, in words."
requirements: []
tasks:
  - "[[TASK-0817-Every-Question-On-A-Card-Has-A-Note-Box-And-Picking-An-Option-Stays-On-It]]"
  - "[[TASK-0818-A-Whole-Card-Note-Reaches-The-Agent-And-A-Long-Option-Ends-With-An-Ellipsis]]"
  - "[[TASK-0819-A-Questions-Name-And-Each-Options-Label-And-Description-Reach-The-Bar-Apart]]"
  - "[[TASK-0820-A-Question-Card-Shows-A-Question-List-The-Current-Question-And-What-The-Agent-Receives]]"
  - "[[TASK-0821-The-Quiet-Bar-Says-What-The-Session-Is-On-And-What-Waits-Elsewhere]]"
  - "[[TASK-0822-The-Register-Rows-And-The-Tests-For-The-Redesigned-Bar]]"
  - "[[TASK-0823-Cockpit-Withdraw-Says-Why-It-Was-Refused]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related:
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
tags: [bar, questions, cards, plugin]
---

# Every question on a card has a note box

## Goal

When an agent asks Edwin several questions on one card, he can now write his own words under each question. Today he cannot. Claude Code's question dialog has a notes field, but the bar that replaces it draws no box, and picking an option jumps straight to the next question. So options that say "say in the note field" cannot be answered from the bar. In Man on spacehopper the agent took back 9 of its 24 cards because Edwin answered in the terminal instead.

The rest of the redesign Edwin accepted on 2026-11-20 comes after the note box. Each question is shown by its short name, each option as its label and description in full, and the bar previews the text the agent will receive. When nothing waits, the quiet bar says what the session is working on and names the project where a prompt waits.

## Scope

In order of delivery (`plan/PLAN.md`):

1. **A note box under every question, and picking an option stays on that question** ([[TASK-0817-Every-Question-On-A-Card-Has-A-Note-Box-And-Picking-An-Option-Stays-On-It|TASK-0817]]). The sidecar already accepts a note per question (`parts[k].text`) and sends it to the agent. Only the bar is missing it.
2. **Two defects in the sidecar's card code** ([[TASK-0818-A-Whole-Card-Note-Reaches-The-Agent-And-A-Long-Option-Ends-With-An-Ellipsis|TASK-0818]]). A Reply's text on a several-question card is stored but never reaches the agent. An option longer than 200 characters is cut with no sign that it was cut; 50 of 417 options across the fleet are.
3. **The plugin keeps each question's short name and each option's label and description apart** ([[TASK-0819-A-Questions-Name-And-Each-Options-Label-And-Description-Reach-The-Bar-Apart|TASK-0819]]). Today it joins label and description into one string and drops the dialog's `header`.
4. **The question card's new layout** ([[TASK-0820-A-Question-Card-Shows-A-Question-List-The-Current-Question-And-What-The-Agent-Receives|TASK-0820]]), as drawn in the accepted redesign.
5. **The quiet bar's new layout** ([[TASK-0821-The-Quiet-Bar-Says-What-The-Session-Is-On-And-What-Waits-Elsewhere|TASK-0821]]).
6. **The capability register and the tests** ([[TASK-0822-The-Register-Rows-And-The-Tests-For-The-Redesigned-Bar|TASK-0822]]).
7. **`cockpit withdraw` says why it was refused** ([[TASK-0823-Cockpit-Withdraw-Says-Why-It-Was-Refused|TASK-0823]]). Withdrawing a card Edwin already answered prints only "cockpit withdraw: HTTP 404". TASK-0816 promised a message that says why. It is small and touches the same card code, so it is here.

**Change and Reply leave question cards.** On a card made of questions, the note boxes replace them. Edwin accepted this with the redesign; it amends [[DES-0018-One-Way-To-Answer-What-Waits-On-You|DES-0018]] D1 for question cards only (recorded in DES-0018's Revisions). Every other card kind keeps all five answers: a proposed edit, an item to accept, a check, a design round.

**Out of scope.** Edwin attaching his own pictures to a note box. The redesign's thumbnails are the pictures already in the note the card is about, shown so he can look at them while he answers. Pictures he adds would need storing and sending to the agent, which nobody asked for.

## Acceptance

- On a card with several questions, every question has its own note box, and what Edwin types in it reaches the agent beside that question's chosen option.
- Picking an option keeps the current question on screen. Edwin moves on with Next, the down arrow, or by clicking a question in the list.
- A note box turns amber when the option chosen for its question asks for a note, and the card says which questions still owe one before it is sent.
- Each question in the list on the left is named by the dialog's `header` (for example "Horns"), with the chosen answer under it. A card with no header shows the question's first words instead.
- Each option shows its label in bold and its description in muted text, in full. An option the agent recommends carries a "recommended" pill.
- No option is cut without "…" at the cut, and an option of up to 600 characters is not cut at all.
- On a several-question card, text sent as a whole-card note (the API's card-level `text`) reaches the agent.
- The card's footer has Previous, Next, Decline, Later, and a primary "Accept · send N answers". There is no Change or Reply on a question card, and both are still on every other card kind.
- "What the agent receives", opened with `w` or a footer button, shows the exact text the agent will receive, and it updates as Edwin answers.
- Pictures in the note the card is about show as thumbnails on the card.
- When nothing waits, the quiet bar shows a state dot, what the session is working on, counts with words ("2 to verify", "1 to decide"), a prompt waiting in another project named by that project, and Sit through and Ask the agent.
- A card filed by an older plugin, with options as plain strings and no header, still shows and answers correctly.
- `cockpit withdraw` on a card Edwin already answered prints the reason it was refused, not an HTTP status.

## Contract change (the card's question fields)

*(Rewritten 2026-11-20 to what was built; the plan's `choices` field was not added, and [[TASK-0819-A-Questions-Name-And-Each-Options-Label-And-Description-Reach-The-Bar-Apart|TASK-0819]]'s Outcome says why.)*

- Each part of a several-question card may carry `header`, the dialog's short name for the question, up to 40 characters. The plugin sends it; `cockpit ask --json` may.
- `options` keeps its shape: strings, "label: description" when the plugin sends them. Each is kept whole up to 600 characters.
- `GET /api/cockpit/cards` adds `note_title` and `pictures` (`[{url, name}]`, the note's last four images) to each card it lists. They are read from the index when the list is served and never stored.
- `POST /api/cockpit/cards/preview` takes a draft answer, the same body as `/answer`, and returns `{ok, text}`: the message that answer would send. It stores nothing and is loopback-only.

## Verification

On 2026-11-20, on the working tree before commit:

- `.venv/bin/python -m pytest -q`: 2,730 passed, 17 skipped, 4 failed. One failure was a link to this feature's change note before the note was written; it passes now. Three are in `tests/test_fleet_validate.py`, which copies this repository and expects its validator to be clean. They fail because on 2026-11-20 the validator's `VERIFY-ACCEPTANCE` rule became an error (its `PROMOTIONS` date) and reports 87 finished features and tasks whose acceptance checks are not walked. None is this feature's. That is Edwin's decision and is not fixed here.
- `cd desktop && node --test tests/*.test.mjs`: 535 passed. One run had a failure in `tests/shell-secret.test.mjs`, a port test that passed three times on its own; it is a timing race when every test file runs at once, not this change.
- `cd desktop && ~/.local/bin/claude plugin test plugin/claude-code`: 83 passed.
- The redesigned card and the quiet line were drawn in headless Chrome from Man on spacehopper's real card, at 1,100 and 760 pixels wide, and compared with the design.

## Findings

- **Impact analysis, 2026-11-20.** DES-0018 D1 (the five answers on every card) is amended for question cards, by Edwin's acceptance; recorded in DES-0018. FEAT-0172's goal names the five answers for every card; its note is updated when TASK-0820 lands, because it is true until then. [[REQ-0026-Only-Human-Owned-Transitions|REQ-0026]], [[REQ-0027-Every-Write-Guarded|REQ-0027]] and [[REQ-0028-Evidence-Names-Its-Witness|REQ-0028]] are not affected: no new write route, and the record of who answered is unchanged. [[ADR-0042-What-May-Be-Framed|ADR-0042]] is not affected: the thumbnails are images from the sidecar, not a framed page.
- **Risk scan, 2026-11-20.** One trigger applies: a contract changes, the card's question fields that Deck and older plugins also read. The change only adds fields, and `options` keeps its shape, so no `RISK-*` note is opened. No new dependency, environment variable, path or long-running step.
- **The plugin change takes effect only in sessions started after it is installed.** A session already running keeps sending options as joined strings, which is why the sidecar keeps reading them.

## Links

- Phase: [[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar|PHASE-047]], reopened 2026-11-20 as the bar's home.
- Acceptance check: [[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question|TST-0115]].
- Code: `desktop/src/renderer/answer-bar.ts` and its CSS, `src/project_os_cockpit/cards.py`, `src/project_os_cockpit/cli.py`, `desktop/plugin/claude-code/hooks/register.ts`.

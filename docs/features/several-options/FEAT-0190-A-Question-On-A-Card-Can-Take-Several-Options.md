---
type: "[[feature]]"
id: FEAT-0190
aliases: ["FEAT-0190"]
title: "A question on a card can take several options, and the record names each one Edwin ticked"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-12-29
updated: "2026-12-29"
source:
  - "Edwin, 2026-12-29, in the bar on card 537c51a54737 (recorded in ADR-0048): 'Accept — option 1: Tick several options now (option 2): a question card can take more than one option, and A2UI waits until two real questions do not fit such a card'"
  - "Edwin, 2026-12-29, the remark with that answer: 'I think the reason none of the agents have asked for these type of questions is because they could not show these type of questions, if the agent has more possibilities I assume it would use them.'"
goal: "When a question allows several options, Edwin ticks the ones he wants in the bar, and the note and the agent get exactly those. An agent can also say what it wanted to ask and could not, so that need can be counted."
requirements: []
tasks:
  - "[[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One]]"
  - "[[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options]]"
  - "[[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks]]"
  - "[[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold]]"
  - "[[TASK-0860-The-Register-The-Change-Note-And-A-Look-At-The-Real-Bar]]"
  - "[[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label]]"
release: ""
acceptance_exception: ""
acceptance: "[[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those]]"
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: ["model:claude-opus-5-6 (independent-reviewer, round 1, A)", "model:claude-opus-5-6 (independent-reviewer, round 1, B)", "model:claude-opus-5-6 (independent-reviewer, round 2)"]
review_date: 2026-12-29
review_verdict: approved
review_round: 2
related:
  - "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"
  - "[[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
  - "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
tags: [bar, questions, cards, plugin, cli]
---

# A question on a card can take several options

## Goal

When a question allows several options, Edwin ticks the ones he wants in the bar above the terminal. The note and the agent get exactly those. Today the bar takes one option and adds "(any number may be chosen)" to the question. Of 18 such questions, Edwin answered six by typing the list. In four he picked one option, and the record cannot say whether he wanted more ([[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar|DES-0019]], "Has anything needed it?").

Edwin chose this in [[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI|ADR-0048]], option 2.

## Scope

1. **The card store** ([[TASK-0856-The-Card-Store-Takes-Several-Options-And-The-Record-Names-Each-One|TASK-0856]]). A question can say that it takes several options. The answer, the line in the note and the message to the session name each one.
2. **The bar** ([[TASK-0857-The-Bar-Draws-Ticks-For-A-Question-That-Takes-Several-Options|TASK-0857]]). Such a question has ticks instead of a single choice.
3. **Claude Code's question dialog** ([[TASK-0858-The-Question-Dialogs-Multi-Select-Becomes-A-Question-With-Ticks|TASK-0858]]). Its `multiSelect` setting becomes such a question.
4. **`cockpit ask`** ([[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]]). It gets `--several`. It also gets `--wanted`, with which an agent says what the card could not hold. The texts that tell agents how to ask name both.
5. **The record of the change** ([[TASK-0860-The-Register-The-Change-Note-And-A-Look-At-The-Real-Bar|TASK-0860]]). The change note, the capability register and a look at the real bar.

**Left out:**

- **Typed number and date fields.** ADR-0048 adds one when a real question needs it. `--wanted` is how that question becomes visible.
- **A2UI forms.** They wait under ADR-0048's rule.
- **Several options on any other kind of card**, such as a design round.
- **More than nine options on one question.** The digit keys go up to nine.
- **Texts for agents in the other projects.** They belong to project-os. See "Where agents read about it".

## Acceptance

- A question marked as taking several options shows a tick box per option. A click or a digit key ticks and unticks. Accept sends exactly the ticked options.
- A question that takes one option looks and works as it does today.
- On a card with several questions, each question keeps its own ticks and its own note box.
- The note's Decision record, the message to the session, the preview in the bar and the stored card name every ticked option.
- A question from Claude Code's dialog with `multiSelect` shows ticks. The words "(any number may be chosen)" are not on the card, and the answer names the dialog's own labels, separated by commas.
- `cockpit ask --several` and `"several": true` in `--json` both file such a question, and `cockpit ask --help` says so.
- `cockpit ask --wanted "a date"` stores those words on the card. The bar, the note and the message do not show them.
- Cards stored before this feature, open or answered, still load, show and answer.

## The contract

This section is the one place that states the shapes. The tasks refer to it.

### On the card

| Field | Where | Meaning |
|---|---|---|
| `several: true` | on a one-question card, or on an entry of `parts` | This question takes any number of its options. Absent means one option, so every stored card keeps its meaning. |
| `labels: ["<label>", …]` | beside `options`, on the card or on an entry of `parts` | The options' own names, in the order of `options`. Claude Code's dialog has them apart, and an option is stored as "label: description". Absent when the asker has no separate names ([[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label\|TASK-0861]]). |
| `wanted: "<text>"` | on the card only | What the agent wanted to ask and the card could not hold. Up to 200 characters. Absent when not given. |

The sidecar refuses a card, and stores nothing, when:

- `several` is anything other than true or false;
- `several` is true on a card whose kind is not `question`;
- `several` is true at the top level of a card that has `parts`: the error says to set it on each question;
- a question that takes several options has fewer than two or more than nine. The error names the question and the count.

A question that takes one option keeps today's behaviour, where options after the ninth are dropped.

### In the answer

| Question takes | Sent and stored |
|---|---|
| one option | `option: 2`, as today |
| several options | `options: [1, 3]`, in rising order with no number twice, and `option` is null |

- Both fields sit at the top of the answer for a one-question card, and in `parts[k]` otherwise. `text` is unchanged.
- `options` sent for a one-option question is refused. So is a number that is not one of the options.
- A single `option: 2` sent for a several-option question counts as one tick. A window that was not restarted sends that.

### In words

`answer_words` in `cards.py` writes the line for the note, the message and the preview, so all three always agree.

- One question: `Accept — options 1, 3: CSV, JSON; and keep the header row`. With one tick: `Accept — option 1: CSV`.
- An entry of a several-question card: `2. Which formats? → CSV, JSON — and keep the header row`.
- Each option is named by its label, the part before its description. With `labels`, that is the label itself. Without, the split is the rule the bar already uses (`barSplitOption`), so a label with "(Recommended)" keeps it.
- Two options of a question never get the same name. When the split would give them one, every option of that question is named by its full text.
- A label that contains a comma is put in double quotes, so the list can be read back.
- An option with no separate description is cut at 120 characters with "…". The stored card keeps the numbers and the full options.

## Edge cases

| Case | What happens |
|---|---|
| Nothing ticked, no note | The question is not answered. Accept is off, on a one-question card too, and the sidecar refuses the answer. Later and Decline work. |
| Nothing ticked, a note typed | The note is the answer. To choose none, Edwin types that or presses Decline. |
| All ticked | Every option is named. There is no "all" shorthand. |
| Ticks and a note | Both are sent and recorded. |
| More than nine options | The card is refused with the count, so no option disappears unseen. The question dialog allows four at most. |
| Digit keys | A digit ticks or unticks that option of the question on screen. A digit above the number of options does nothing. In the note box a digit is text. |
| Later, then coming back | The card returns with nothing ticked. Later stores no half-made answer today, and that stays so. |
| Another card, then back | The ticks are gone, as a single choice is today. |
| Another question on the same card, then back | The ticks and the note are still there. |
| A repaint while ticking | Ticks, note and keyboard focus stay. |
| Decline with some ticks | The typed notes are sent and the ticks are not, as with a single choice today. |
| The line is over the note's 2,000 characters | As today: the answer is not recorded, the card stays open and the bar says why. |
| Old plugin, new sidecar | The old plugin sends only the words "(any number may be chosen)". On a card from the dialog, the sidecar reads them as `several` and removes them. |
| New plugin, old sidecar | The plugin still adds the words. An old sidecar ignores `several` and shows the words, as today. |
| New `cockpit ask`, old sidecar | The card is filed with one option. `cockpit ask` prints that the sidecar must be restarted. |
| Old window, new sidecar | One choice is sent and counts as one tick. |
| Card stored before this feature | It stays as it was filed, with one option, also when its title has the words. |

## What the card could not hold

Edwin's remark on ADR-0048 is that agents never ask for what they cannot show. So a count of filed questions cannot prove that nothing else is needed. `cockpit ask --wanted "<what>"` lets the agent say it when it files the nearest question the card can hold.

```
cockpit ask --note REL-0001 --option "This week" --option "Next week" \
  --wanted "a date" "When do you want to walk the release test?"
```

Count them across all projects:

```
python3 - <<'EOF'
import glob, json, os
for f in sorted(glob.glob(os.path.expanduser("~/Dev/repos/*/.cockpit/cards.json"))):
    for c in json.load(open(f)).get("cards", []):
        if c.get("wanted"):
            print(f.split("/")[-3], c["card_id"], c["wanted"], "|", c["title"][:80])
EOF
```

**Its limit.** On 2026-12-29, 266 of 301 question cards came from Claude Code's dialog, and that dialog has no field for this. The message the agent gets after using the dialog therefore says to use `cockpit ask --wanted` when the question wanted more. A missing count is still not proof that nothing was missing.

## Where agents read about it

| Text | Owner | In this feature |
|---|---|---|
| `cockpit ask --help` (`src/project_os_cockpit/cli.py`) | this repository | changed in [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]] |
| The refusal and the reminder an agent reads (`desktop/plugin/claude-code/hooks/register.ts`) | this repository | changed in [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]] |
| `LLM_BRIEF.md` | this repository | changed in [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]] |
| `tools/instructions/COCKPIT.md` and `tools/skills/cockpit-driving/SKILL.md` | this repository: the template does not ship either file, and no other project has them | changed in [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]] |
| `.claude/skills/cockpit-driving/SKILL.md` | generated; it only points to the skill above | not edited |
| A rule for every project: a new template file, or `tools/instructions/LIFECYCLE.md` beside "When to pause for the user" | project-os, where the choice is still open | not edited here; [[TASK-0859-Cockpit-Ask-Can-Ask-For-Several-Options-And-Say-What-The-Card-Could-Not-Hold|TASK-0859]] holds the text to propose |
| `tools/cockpit/` in each project, the copied command | project-os, by release | reaches the projects with the next `release-to-project-os.sh` run |

## Verification

- [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]] is Edwin's own check, in the app.
- [[TST-0131-The-Card-Store-And-Cockpit-Ask-Take-Several-Options|TST-0131]], [[TST-0132-The-Bar-Ticks-Several-Options-By-Mouse-And-By-Keyboard|TST-0132]] and [[TST-0133-The-Question-Dialogs-Multi-Select-Reaches-The-Card|TST-0133]] are the automated tests: the sidecar and command, the bar, and the plugin.

**Run on 2026-12-29, after the review's fixes.**

- Python suite (`.venv/bin/pytest -q`): 2963 passed, 17 skipped, in 10 minutes 19 seconds.
- Desktop suite (`cd desktop && npm run build && node --test tests/*.test.mjs`): 624 passed.
- Cockpit plugin tests (`cd desktop && command claude plugin test plugin/claude-code`): 88 passed. The first run had one failure; the six runs after it had none, and the failing test was not identified.
- Before the review's fixes, an agent looked at the drawn cards in a harness and found no defect in this feature's code. What it saw is in [[TST-0130-Several-Options-Are-Ticked-In-The-Bar-And-The-Agent-Gets-Exactly-Those|TST-0130]], "Agent pre-walk".

**Edwin's check.** TST-0130 passed on 2026-12-29 in the running app (the macOS release ledger holds the result). No note was typed on the two cards, so that part rests on the agent's look.

**Review.** Approved in round two on 2026-12-29. Not looked at in a drawn bar: the option names after [[TASK-0861-The-Record-Names-Each-Ticked-Option-By-Its-Whole-Label|TASK-0861]] and ⌘⏎ after [[TASK-0862-Command-Enter-Accepts-Wherever-The-Bar-Has-The-Keyboard|TASK-0862]]. Both have automated tests.

## Review

Round 1, 2026-12-29. Two reviewers in clean contexts, both Opus 5.6, worked one after the other from one packet on commit `dd59f72b`. The packet's diff was 1,682 lines, over the 1,500 the playbook warns at; the size was accepted. Both returned **changes-requested** for the same defect and refuted nothing else.

| Claim | Verdict | Evidence |
|---|---|---|
| The Decision record, the message and the preview name every ticked option | **refuted** | With "Python: 3.11" and "Python: 3.12" ticked, all three say `Which versions? → Python, Python`. `option_label` in `cards.py` cuts at the first ": ". |
| The answer names the dialog's own labels | **refuted** | The same cut. A label over 60 characters is recorded with its description attached. |
| The stored card names every ticked option | holds | It keeps the numbers and the full options. |
| Tick boxes, click and digit keys, Accept sends exactly the ticks | holds | `answer-bar.test.mjs` and `answer-bar-wiring.test.mjs`; dropping the send line fails 3 tests. |
| A question that takes one option looks and works as before | holds | Reviewer B compared the bar before and after on 18 card and key sequences: no difference. |
| Each question keeps its own ticks and note | holds | The wiring test goes to the other question and back. |
| A dialog question shows ticks and not the words "(any number may be chosen)" | holds | `ask-dialog.test.ts`; dropping `several` fails 3 plugin tests. |
| `--several`, `"several": true` and `--help` | holds | The three tests in `test_cli_ask.py`, and `--help` was run. |
| `--wanted` is stored and not shown | holds | `test_wanted_reaches_no_text_anyone_reads`; no read of it in `desktop/src`. |
| Cards stored before this feature still work | holds | `test_cards_stored_before_several_options_load_list_and_answer`. |
| The texts for agents, the change note, the register and the look at the bar | holds | Read in the diff. |
| TST-0131, TST-0132 and TST-0133 fail when their behaviour is broken | holds | Reviewer A broke one guard for each: 9, 3 and 3 failures. No case had two options with the same words before the colon. |
| TST-0130 fails when its behaviour is broken | not checked | It is Edwin's own check. |

What else they noticed, and what was done:

1. **Asking the same question again with other options returns the old card.** Fixed in TASK-0861.
2. **`true` and `1.7` are read as option 1.** The bar never sends them. Fixed in TASK-0861.
3. **The test notes still say their cases do not exist.** Fixed in TASK-0861.
4. **"⌘⏎ accept" does nothing outside a text box.** It is older than this feature. Fixed in [[TASK-0862-Command-Enter-Accepts-Wherever-The-Bar-Has-The-Keyboard|TASK-0862]].
5. **Edwin's try differs from TST-0130's steps:** CSV was the default, and no note was typed. The result in the ledger says so.

Round 2, 2026-12-29. One reviewer in a clean context, Opus 5.6, read the code changes from `2ef5f56e` to `7977e9c3` and returned **approved**.

| Refuted in round 1 | Verdict | Evidence |
|---|---|---|
| The Decision record, the message and the preview name every ticked option | fixed | `test_two_ticked_options_are_each_named_whole`, in a run of the two card test files: 133 passed. |
| The answer names the dialog's own labels | fixed | The same test's "a colon" and "over 60" cases, for the sidecar. The plugin and bar parts were read, not run. |

Notes 1 and 2 above were confirmed fixed. The reviewer broke no guard and did not check notes 3 and 4. The author's session then ran the desktop suite (624 passed) and the plugin suite three times (88 passed each time).

## Assumptions

Edwin did not say these. Each takes the reading his answer supports most directly.

1. A question with no tick and no note is unanswered. Otherwise the record would again be unclear, which is what this feature repairs.
2. "The form Claude Code expects" is the dialog's own labels, separated by commas. The plugin refuses the dialog and the answer arrives as the next prompt, so there is no dialog result to fill in.
3. Later and moving to another card clear the ticks, because they clear a single choice today.
4. `COCKPIT.md` and the cockpit-driving skill may be edited here. [[DES-0018-One-Way-To-Answer-What-Waits-On-You|DES-0018]] calls `COCKPIT.md` template-owned, but the file is not in project-os and exists only in this repository.

## Impact analysis (2026-12-29)

- [[REQ-0026-Only-Human-Owned-Transitions|REQ-0026]] (only a person makes a person's decision), [[REQ-0027-Every-Write-Guarded|REQ-0027]] (every write is guarded) and [[REQ-0028-Evidence-Names-Its-Witness|REQ-0028]] (the record says who answered): no conflict. The feature adds no write route and does not change who signs an answer.
- [[DES-0018-One-Way-To-Answer-What-Waits-On-You|DES-0018]], D1 (the answers a card offers): no change. A question card keeps Accept, Decline and Later.
- [[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box|FEAT-0184]]: its acceptance check [[TST-0115-A-Several-Question-Card-Is-Answered-With-A-Note-Under-Each-Question|TST-0115]] still holds, because its questions take one option.
- Deck, the sibling app, reads the same cards. It must learn `several` and `options`; the register rows say so.

## Risk scan (2026-12-29)

One trigger applies: the card's contract changes. The change only adds fields, and the old shapes are still read, so no `RISK-*` note is opened. There is no new dependency, environment variable, path or long-running step, and no new security exposure.

## Links

- Phase: [[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar|PHASE-047]]
- Plan: `plan/PLAN.md`

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> 2 questions
> → Accept:
> 1. Which export formats do you want? → CSV, PDF
> 2. Which one is the default? → CSV: Exports start as a table

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> Test: which columns should an export have?
> → Accept — options 1, 2, 3: Name, Date, Status

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> What may I do now?
> → Accept — options 1, 2: Restart the cockpit, Push the cockpit project to GitHub

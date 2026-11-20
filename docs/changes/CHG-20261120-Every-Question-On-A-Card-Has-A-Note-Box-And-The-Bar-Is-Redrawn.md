---
type: "[[change]]"
id: CHG-20261120-Every-Question-On-A-Card-Has-A-Note-Box-And-The-Bar-Is-Redrawn
title: "Every question on a card has a note box under it, the question card and the quiet line are redrawn, and the bar can show what the agent will receive"
status: merged
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"]
commit: ""
pr: ""
impacts: ["desktop/src/renderer/answer-bar.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "src/project_os_cockpit/cards.py", "src/project_os_cockpit/server.py", "src/project_os_cockpit/cli.py", "desktop/plugin/claude-code/hooks/register.ts"]
platforms: []
issues: []
features: ["[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261117-An-Agent-Takes-Back-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# Every question on a card has a note box, and the bar is redrawn

## Summary

Edwin can now write his own words under each question on a card in the bar. Before this change there was no box to write in. Claude Code's question dialog has a notes field, but the bar that replaces it drew none, so an option that said "say in the note field" could not be answered from the bar. In Man on spacehopper on 2026-11-20 a card of four questions asked for exactly that.

The question card and the quiet line, the bar shown when nothing waits, are also redrawn to the design Edwin accepted the same day (https://claude.ai/artifact/XJaH2tERgYd2VJGahAkPgd).

## What changed

**On a question card** (any card kind without its own handler, which includes every card from `cockpit ask` and the question dialog):

- **A note box under the options.** What Edwin types goes to the agent beside that question's chosen option. A note alone, with no option, answers a question.
- **Picking an option stays on that question**, so a note can follow it. Before, a pick jumped to the next question. ↓ and ↑, the Next and Previous buttons, or a click in the list move between questions. `n` puts the keyboard in the note box. ⌘⏎ there accepts, and Esc gives the keys back to the bar.
- **An option that asks for a note turns the box amber.** The test is the words "note field" or "note box" in the option. The footer says which questions still owe a note. It does not stop Accept.
- **The questions are listed on the left**, each by the dialog's short name ("Horns", "Seam") or, without one, its first words. Under each is the answer given: "Not yet + note", or "note owed · Not yet" in amber.
- **Each option shows its label in bold and its description in muted text.** The bar splits the option at its first ": " when the part before it is 60 characters or fewer. "(Recommended)" and "(proposed)" become a small pill.
- **Pictures in the card's note** show as up to four thumbnails. A click opens the note.
- **The header** names who asks, the note as a chip with its ID and title, and "card i of n".
- **The footer** has Previous and Next, then Decline, Later and a primary Accept. Accept reads "Accept · 2 of 4 answered" until every question has an answer, then "Accept · send 4 answers".
- **No Change or Reply.** The note boxes replace them. Every other card kind keeps all five answers. This amends DES-0018 D1 for question cards only; Edwin accepted it with the design.
- **"What the agent receives"** (`w`, or the footer button) opens a box with the message Accept would send, updated as Edwin answers. The sidecar builds it with the same function that sends the answer, so the two cannot differ.

**When nothing waits**, the quiet line shows a green dot with "Nothing waits on you", then what the session is on ("The session is on TASK-0037 …", from the Now trail). After that come the counts in words ("2 to verify"), a prompt waiting in another project named by that project ("1 prompt in Your Trainer", a click opens it), Sit through and Ask the agent. The project's own name moved into the hover text, as in the design. On a narrow window the buttons move to a second row.

**In the sidecar:**

- On a several-question card, text sent for the card as a whole (the answer's `text`) now reaches the agent, as "On the whole card: …". It was stored and dropped before. The bar does not send it any more, but `cockpit` callers and older bars can.
- An option is kept whole up to 600 characters (200 before, cut with no sign). A longer one is cut at a word and ends with "…". On 2026-11-20, 50 of the 417 options across the fleet's cards were longer than 200.
- `GET /api/cockpit/cards` adds `note_title` and `pictures` to each card it lists. Both are read from the index at that moment and never stored on the card.
- `POST /api/cockpit/cards/preview` with a draft answer returns the message it would send. It stores nothing and is loopback-only.

**In the plugin:** a card made from the question dialog keeps each question's `header` as `parts[k].header`.

**In the CLI:** `cockpit withdraw` against a sidecar started before the withdraw route existed now says so and asks for a restart. It used to print only "HTTP 404" ([[TASK-0823-Cockpit-Withdraw-Says-Why-It-Was-Refused|TASK-0823]]).

## Not done, and why

- **The design's planned `choices` field was not added.** The planner's contract had the sidecar store each option as `{label, description, recommended, asks_note}` beside `options`. The bar splits the "label: description" string itself, which also works for cards filed by older plugins and by `cockpit ask`. Deck, if it draws the same layout, has to split the same way; the register's `shell.agents.cards` row says how.
- **The quiet line does not say how long the session has been on its item** (the design's "· 6 min"). The Now trail carries no start time for the item, and adding one is sidecar work outside this change.

## Impact

- **Desktop**: `barQuestionHtml`, `barNoteHtml`, `barSplitOption`, `barFirstWords`, `barSetNote`, `barGoPart`, `barNotesOwed` and the redrawn `barQuietHtml` in `answer-bar.ts`; the note box's focus, keys, the preview box and the open-project click in `renderer.ts`; their styles in `renderer.css`.
- **Sidecar**: `OPTION_LIMIT`, `_option_text`, `note_pictures`, `preview_text` and the whole-card line in `answer_words` (`cards.py`); `_card_context` and `_serve_card_preview` (`server.py`).
- **CLI**: `cmd_withdraw` (`cli.py`).
- **Plugin**: `dialogCard` keeps `header` (`hooks/register.ts`). It takes effect in Claude sessions started after the plugin is rebuilt and installed.
- **Capability register**: `shell.agents.cards`, `shell.agents.claude-plugin` and `cli.withdraw` gain dated lines, and the change log gains one.
- Takes effect at the next cockpit restart.

## Verification

- Python: 2,730 passed, 17 skipped on 2026-11-20. The three failures in `tests/test_fleet_validate.py` are not this change. They copy this repository and expect its validator to be clean, and since 2026-11-20 its `VERIFY-ACCEPTANCE` rule reports 87 errors (see FEAT-0184's Verification). New tests: a note on each question and on the whole card reach the agent; a long option is kept whole and a cut ends at a word; a listed card carries its note's title and last pictures; the preview is the message an answer sends and stores nothing; `cockpit withdraw` explains an older sidecar's 404 and names an unknown card. `tests/test_remote_peer_refusal.py` counts one more loopback-only route (41 guarded, 50 guard calls).
- Desktop: 535 passed. New and changed tests cover the note box, a pick staying on its question, the question list, label and description, the pill, the amber box, the pictures with the sidecar's address, the Accept label, the open preview, and the quiet line's parts.
- Plugin: 83 passed; the dialog test checks `header` is kept.
- The card and the quiet line were drawn in headless Chrome from Man on spacehopper's real card, at 1,100 and 760 pixels wide, and compared with the design.
- An agent pre-walked TST-0115 in the live harness against a real sidecar; steps 2 to 9 passed (TST-0115, "Agent pre-walk"). It found that the next card's preview briefly showed the last card's message and that every preview error promised a restart would fix it; both are fixed. Desktop suite after the fixes: 535 passed.
- After the independent review (FEAT-0184, "Review, round 1"): an issue at triage keeps Change and Reply; the preview says what a later session or an overturned lapse is sent; Decline carries the notes typed so far; "(Recommended)" is read only at the end of a label; a note embed is not a picture, and a missing picture no longer takes one of the four places. Card, withdraw, lapse and remote-refusal tests 99 passed; desktop 535 passed.
- After Edwin's first look: the quiet bar grew into the note view's height, because the bar element shares the `bar-quiet` class that the line inside it grows by. Fixed in `renderer.css`; the line is one row, 36 pixels, when its buttons fit (TASK-0821). Desktop 536 passed.

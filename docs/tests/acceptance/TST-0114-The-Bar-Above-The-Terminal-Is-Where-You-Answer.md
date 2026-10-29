---
type: "[[test]]"
id: TST-0114
aliases: ["TST-0114"]
title: "The bar above the terminal is where Edwin answers: a card about a note, five answers by key, prompts in both places, and Later that comes back"
status: active
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
scope: feature
level: acceptance
entrypoint: "The cockpit window: the bar between a note and the terminal, a terminal running Claude, and a note's status row"
command: ""
last_verified: ""
covers: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
issues: []
tasks: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]", "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]", "[[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px]]", "[[TASK-0760-The-Status-Row-And-The-Review-Desk-Use-The-Five-Answers]]", "[[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked]]", "[[TASK-0787-The-Reviews-Findings-Are-Fixed]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0106-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
area: ""
after: []
tags: [test, acceptance, bar]
---

# The bar above the terminal is where Edwin answers

## Purpose

Confirms FEAT-0172's seven acceptance lines in the running app, one step each. The automated tests already prove the logic (named under each step); this walk proves it on screen, in Edwin's window, after a restart.

## Setup

- The cockpit app restarted on a build with commit e8c0883 or later.
- A project open with a cockpit terminal running Claude, and a note in it with a sentence to quote. A test requirement at `draft` for step 6.
- The window at its usual size, and once at 700 px high for step 1.

## Steps

1. **The quiet bar.** With nothing waiting, look at the space between the note and the terminal. Resize the window to 700 px high.
2. **A card about a note.** In the terminal, ask Claude to run: `curl -s -X POST "$(cat .cockpit/url)/api/cockpit/cards" -H 'Content-Type: application/json' -d '{"note":"<ID>","title":"Is this sentence right?","passage":{"quote":"<an exact sentence from the note>"},"options":["Yes","No"]}'`. Have no note open when it arrives, then open another note and press o in the bar.
3. **A card with no note.** Send the same request without `note`.
4. **The five answers by key.** Press ⌘J, then 2, then r, type a reply, then ⌘⏎. File a second card and answer it with a.
5. **A permission prompt in both places.** Ask Claude to run a command that needs permission. Answer it once from the bar (a) and once from the project card on the left.
6. **The status row and review desk.** Open the test requirement and look at its status row. Open the review desk on a proposed ADR or requirement.
7. **Later.** File a card and press l. Then let Claude finish a turn; then file another and press l and edit its note; then file a third, press l, and wait an hour or leave it to the next day's walk. While you wait for a Later card to return, edit no note, and do not let Claude edit the first or third card's note: an edit brings a card back by itself, so the step would no longer show the pause or the hour.

## Expect

- **Step 1.** One line, about 35 px, saying "Nothing waits on you in <project>", with a button per kind of waiting row and "Ask the agent…". At 700 px high the terminal still shows its prompt. The 35 px come from the note area, where nothing sat before; Edwin accepted that on 2026-10-29 ("that is fine"). (Measured: TASK-0758.)
- **Step 2.** The bar shows who asks, "<ID> › “<quote>”", the question, options 1 and 2 and the five answers. With no note open, the note opens above the bar scrolled to the quote, which is highlighted. With another note open, the page stays until o. (Tests: `test_a_card_names_its_note_and_passage_and_takes_the_five_answers`; harness shots.)
- **Step 3.** The reply is a 400 saying a card must name the note it is about, and no card appears. (`test_a_card_that_names_no_note_is_refused`.)
- **Step 4.** Exactly Accept, Change, Reply, Decline and Later, each with its key. The reply lands in the note as a Decision record line naming Edwin's OS username and "asked by …", and the card leaves the bar. A card filed with `curl` names no session, so its answer is not typed into any terminal; delivery to the asking session is FEAT-0173's check, through `cockpit ask`. The second card's Accept is recorded the same way. (`test_an_answer_is_written_into_the_note_as_edwins`, `answer-bar-wiring.test.mjs`; delivery: `test_an_answer_goes_to_the_live_session_that_asked`.)
- **Step 5.** The prompt shows first in the bar, with Approve and Deny, and on the project card. Under the bar's command: "Why, in Claude's words: …" when the call carries a description (a Bash call does), and "Working on <ID> <title>" once the session has written a ticket. It does not show what Claude said before the call (FEAT-0172, Known limits). Answering in either removes it from both within a second. (Approve and Deny are kept for prompts; FEAT-0172 open question 4.)
- **Step 6.** The status row offers Accept and Decline (no Approve, no Supersede). On a proposed ADR or requirement the review desk offers Accept and Decline only; Change belongs to a proposal set or a design, and Reply to a question, neither of which this step opens. Accepting the requirement writes `approved` and a Decision record line saying Accept. (`test_the_status_row_uses_the_five_answers`.)
- **Step 7.** Each card leaves the bar at l, and comes back on screen without a click: the first when Claude's turn ends, the second when its note is saved, the third after an hour. Nothing is written into a note by Later. (`test_later_puts_a_card_away_and_writes_nothing`, `test_later_comes_back_when_the_note_changes`, `test_later_comes_back_after_an_hour_or_at_the_next_pause`, `test_a_pause_brings_a_later_card_back_on_screen_through_the_stop_hook`, `test_the_last_pause_survives_a_sidecar_restart`; the hour's timer: `answer-bar-wiring.test.mjs`.)

## Not this check

- Agents asking from a terminal with `cockpit ask`, Claude's question dialog as a card, and an answer reaching a later session: FEAT-0173's check.
- Edits, whole items, design rounds, checks and widgets in the bar: FEAT-0174 to FEAT-0176.

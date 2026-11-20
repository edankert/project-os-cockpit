---
type: "[[feature]]"
id: FEAT-0172
aliases: ["FEAT-0172"]
title: "The bar above the terminal is a card that grows, names the note and passage each request is about, and takes the five answers; a permission prompt is in both the bar and its project card"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: "2026-10-30"
source:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'Approach' rules 1 to 3, round 3, D1, D3 and D6"
  - "Edwin 2026-10-29, accepting DES-0018 round 3: 'I accept, please restart.'"
goal: "Everything that waits on Edwin in the open project arrives in one bar between the note and the terminal, one card at a time. Each card names a note and a passage, the note above scrolls there and highlights it, and the card takes Accept, Change, Reply, Decline or Later plus its own options. A permission prompt for the open project is in the bar and in its project card from one approval record, so answering either clears both."
requirements: []
tasks:
  - "[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]"
  - "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]"
  - "[[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px]]"
  - "[[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node]]"
  - "[[TASK-0760-The-Status-Row-And-The-Review-Desk-Use-The-Five-Answers]]"
  - "[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"
  - "[[TASK-0762-The-Bars-Acceptance-Check-Is-Written-And-Walked]]"
  - "[[TASK-0787-The-Reviews-Findings-Are-Fixed]]"
  - "[[TASK-0803-Cmd-J-Reaches-The-Bar-From-Inside-A-Framed-Page]]"
  - "[[TASK-0798-The-Quiet-Bar-Counts-What-Still-Waits]]"
  - "[[TASK-0799-A-Cards-Note-Opens-Scrolled-To-Its-Passage]]"
  - "[[TASK-0807-The-Start-Up-Cleanup-Keeps-A-Sidecars-Fresh-Address-File]]"
release: ""
acceptance_exception: ""
acceptance: ""
design: "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
reviewed_by: "model:claude-opus-5-5 (round 2, one reviewer, clean context)"
review_date: 2026-10-29
review_verdict: approved
review_round: "2"
review_response: "All ten findings acted on in TASK-0787: seven defects fixed with tests that fail when each fix is undone, the criteria and TST-0114 reworded, and the permission prompt shows Claude's line on why and the session's step, while the agent's last message has no source and is recorded as a known limit."
review_response_date: 2026-10-29
related:
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
  - "[[FEAT-0060-Transitions-And-Ticks-On-The-Note]]"
  - "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
  - "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
---

# The bar above the terminal is where you answer

## Goal

The bar above the terminal is the one place Edwin answers what waits on him in the open project. It is a card that grows (D6, option B): one quiet line when nothing waits, and a card with the request, its options and the five answers when something does. The note the card names is open above it with the passage highlighted.

## Scope

- **The bar and its card store.** One list of waiting cards per project, served by the sidecar. Each card names its note, the passage (a quote or a heading), who asked, and what answers it takes. A card that names no note is refused; on its own that would have prevented the 2026-10-29 incident.
- **The five answers (D1).** Accept, Change, Reply, Decline and Later, plus the options a card offers. Later puts the card away until the next pause, for an hour, or until the note changes; it is not a no. *(Since 2026-11-20, [[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box|FEAT-0184]]: a question card answers with Decline, Later and Accept, and a note box under each question takes the place of Change and Reply. Every other card kind keeps all five. This follows DES-0018's 2026-11-20 revision of D1.)*
- **The note as context.** Opening a card opens its note in the centre pane, scrolls to the passage and highlights it. "Changed since asked" shows an edit made after the card was filed.
- **Permission prompts in both places.** The open project's prompt is at the front of the bar, with the command in full, Claude's own line on why when the call carries one (a Bash or Agent call's `description`), and the item the session works on now (FEAT-0163's Now trail, when the session wrote it). Every project's prompt stays in its project card (TASK-0739). Both read one approval record, so answering in either clears both. The scope first promised "what the agent said just before"; no source carries it (see Known limits).
- **The status row and the review desk stay (D3).** Their verbs are renamed to the five answers (D1), and they write the same record as the bar.
- **The quiet bar** offers what Edwin can start: a triage round, a decision, a walk, with the same counts as the left pane's rows, and "Ask the agent…".

Out of scope: an agent filing cards (FEAT-0173), the other card kinds (FEAT-0174 to FEAT-0176), the queue and sittings (FEAT-0177).

## Acceptance

1. With nothing waiting, the bar is one line, 35 px high, taken from the note area. Nothing sat between the note and the terminal before, so the bar's height is new space taken from the note. Edwin, 2026-10-29: "that is fine". *Was: "one line no taller than today's empty space above the terminal", which was 0 px and so could not hold (TASK-0758).*
2. A card filed with a note and a quote, arriving while no note is open, opens the note above the bar scrolled to that quote, with the quote highlighted. A card that arrives while Edwin reads another note waits for him: the page stays until he presses o or the card's link. Edwin, 2026-10-29: "wait". *Was: "opens the note above the bar scrolled to that quote", which did not say what happens when another note is open (open question 3).*
3. A card filed with no note is refused by the sidecar with a message saying a note is required.
4. Each card offers exactly Accept, Change, Reply, Decline and Later, plus any options it carries; a key answers each. *(Question cards since 2026-11-20: Decline, Later and Accept, with a note box per question; see FEAT-0184.)*
5. A permission prompt raised in the open project appears in the bar and in its project card; answering in either removes it from both within a second.
6. The status row and the review desk use the same five words. The bar and the status row both write a dated Decision record line into the note, signed by whoever answered; the status row writes it only when a reason is typed in its "why" box, as FEAT-0095 set (Edwin, 2026-10-29, after the agent pre-walk of TST-0114 found the conflict); the status row also changes the note's status, and the bar's answer to a question does not. *Was: "write the same record as the bar", which did not say what the record is.*
7. Later hides a card and brings it back at the next pause, after an hour, or when its note changes, whichever comes first.

## Findings

- The space above the terminal has been empty since [[TASK-0703]] removed the band (DES-0017).
- The approval record and its route exist (FEAT-0159). TASK-0739 put each prompt in its project card.
- The status row offers the server's legal moves (FEAT-0059, FEAT-0060), and a decision's options are parsed by FEAT-0097. Both are inputs to a card, not things to rebuild.
- Round 3's page draws the bar in scenarios 1 and 3: `docs/designs/DES-0018-round-3-one-bar.html`.

## Known limits

- **A permission prompt does not show what the agent said just before the call.** The approval record (`approvals.ask`) keeps the session, the tool, its input and the command. The plugin's offer (`askCockpit` in `desktop/plugin/claude-code/hooks/register.ts`) sends nothing more. The session tracker keeps the prompts Edwin typed, the calls running and the tickets touched, not Claude's own text. Claude Code hands over `last_assistant_message` only at the end of a turn (Stop), after the call has run. The text is in the session's transcript file, whose path the tracker keeps; reading it is not built. What the bar shows instead is Claude's line on why, which a Bash or Agent call carries as `description`, and the session's Now item.
- **An answer is saved on the card before it is written into the note.** `CardStore.answer` records the answer, and then the route writes the Decision record line. A sidecar killed between the two leaves a card marked answered with no line in its note. A write the note refuses is handled (the card goes back to open); a crash is not.
- **`append_decision` takes no stale-file check.** It only appends a dated line under "Decision record", so it cannot overwrite an edit made since the note was read, and the bar sends no file time for it.

## Review

Round 1, 2026-10-29: two reviewers, each from a clean context, read commits 1e379d9, e8c0883 and f8cf278. The verdict is changes-requested. Every finding was acted on in [[TASK-0787-The-Reviews-Findings-Are-Fixed]].

| # | Claim | Verdict | What was done |
| --- | --- | --- | --- |
| 1 | Later and Decline are refused on a card with several questions until each question is answered, though the bar keeps both enabled and sends no answers for them. | Confirmed defect | `CardStore.answer` takes Later and Decline without per-question answers. `test_later_and_decline_on_a_card_with_several_questions_need_no_answer_to_each` covers both verbs. |
| 2 | A key sends an answer the bar draws disabled, so `a` on a card with unanswered questions reaches the server and fails. | Confirmed defect | `barAnswerEnabled` and `barOffered` in `answer-bar.ts` decide for both the drawing and `barOnKey`. A wiring test presses a, r and c on such a card and sees nothing sent, then l sends Later. |
| 3 | A card put away with Later never comes back on screen at the next pause or after an hour: the Stop sets a time and tells no one, and the bar has no timer. | Confirmed defect | A Stop now publishes `cockpit:card` for each card it brings back. `GET /api/cockpit/cards` gives `next_due`, and the bar sets one timer to it. Tests go through the Stop hook route and fail when the pause publishes nothing or is not recorded; a wiring test fails without the timer. |
| 4 | The last pause lives only in memory, so after a sidecar restart a Later card waits for the next Stop. | Confirmed defect | The last pause is kept in `.cockpit/cards.json` beside the cards. The file is now `{cards, last_pause}`; a file in the old shape, a bare list, still loads. |
| 5 | The passage highlight counts offsets on whitespace-collapsed text and applies them to the raw text, so a run of spaces before the quote marks the wrong characters. | Confirmed defect | `barQuoteSpans` maps each matched character back to its node and raw offset. A node test runs the real `barMarkQuote` on nodes with runs of spaces and newlines; the old function fails it. |
| 6 | The same agent asking the same question again while its card is put away gets the hidden card back, still hidden. | Confirmed defect | Refiling reopens a card put away with Later. Tested. |
| 7 | `CardStore.file` checks the kind before the kinds are loaded, so a direct caller is refused a kind its module registers. | Confirmed defect | `file` loads the kinds first. Tested. |
| 8 | The scope promises a prompt shows what the agent said just before and the step it is doing; the bar shows neither. | Partly confirmed | The step is shown from the Now trail, and Claude's own line on why from the call's `description`. The agent's last message has no source the bar can read; the scope says so and Known limits explains why. |
| 9 | Criteria 1, 2 and 6 no longer say what was decided; TST-0114 step 6 and step 7 are wrong. | Confirmed | The criteria are reworded with the earlier wording kept in italics. TST-0114 step 6 expects Accept and Decline only; step 7 says not to edit any note while waiting. |
| 10 | The answer is saved before the note is written; `append_decision` has no stale-file check. | Not a defect | Both recorded under Known limits. |

### Round 2, 2026-10-29: approved

One reviewer in a clean context checked the fixes against main at f5bd044 and approved. Round one's verdict was changes-requested from two reviewers; the `review_verdict` field now holds round two's.

All ten findings are acted on: nine fixed, the tenth recorded under Known limits. Six Python fixes were broken on purpose and each failed a test (Later and Decline on several questions, the Stop hook's publish, `next_due`, the saved last pause, refiling, loading kinds before the check).

The three desktop fixes (disabled keys, the Later timer, the highlight's offsets) were checked by reading the code and their tests, not by breaking them; the budget ran out.

## Tasks

The plan is `plan/PLAN.md`. TASK-0756 to TASK-0759 record code written before it had a task; TASK-0760 to TASK-0762 are what remains. TASK-0787 fixes the first review's findings.

## Open questions

1. ~~Where is a card stored?~~ Answered by the build (TASK-0756): in `.cockpit/cards.json` under the project, beside the approvals. It is gitignored and survives a sidecar restart. The note keeps the answer, not the question.
2. ~~How does the bar fit beside the terminal at 700 px high?~~ Answered by TASK-0758's measurements. At 1280×700 a three-option card is 194 px and shows in full, and the terminal keeps 17 rows. At 900×700, the app's minimum width, a long card scrolls inside its 46 % cap while its five answers stay pinned in view. The quiet bar is one 35 px line, taken from the note area, where nothing sat before.
3. ~~**Does a card that arrives take the page?**~~ **Answered.** Edwin, 2026-10-29: "wait". A card that arrives does not take the page. The scope above says opening a card opens its note. The build does not navigate away from a note Edwin is reading when a card arrives; it opens the card's note only when no note is open, or when he presses o or the card's link. This follows D10's "came to you where you already were". Recommendation: keep it.
4. ~~**Does D1's rename cover permission prompts?**~~ **Answered.** Edwin, 2026-10-29: "keep". Prompts keep Approve and Deny. The bar and the project card both offer Approve and Deny for a prompt, not the five answers. D1 says every surface is renamed. Recommendation: keep Approve and Deny, because a prompt's record (`granted`, `denied`) belongs to FEAT-0159 and Claude Code, and Change, Reply and Later have no meaning for it.
5. ~~**What does Defer become?**~~ **Answered.** Edwin, 2026-10-29: "keep defer". Defer stays the card's own option. An issue at triage offers Accept, Defer and Decline. Defer writes `deferred`, which no answer means. TASK-0760 keeps Defer as the card's own option; the alternative is to make it Later.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> The push button is fixed (c9c5b03): the shell killed `git push` after 60 seconds while the pre-push tests were still running, so nothing was pushed. Your running cockpit still has the old code, and it inherited this Claude session's environment (CLAUDECODE, TMUX, TMUX_PANE and others) when I relaunched it. Shall I restart it now from a clean login shell?
> → Accept — option 1: Restart it now (Recommended): I stop the cockpit (pid 23089) by its pid and start it with npm start from a clean login shell, so it carries your normal environment. Your tmux terminals survive.

> [!note] Closed without the walk — 2026-10-30 (user:edwin)
> Asked whether FEAT-0172 closes now or waits for his walk of TST-0106 to TST-0114, Edwin answered in the terminal: "1 close". FEAT-0172 is done. TASK-0757 and TASK-0762 are done with their walk struck out, and TST-0106 to TST-0114 stay `active` for him to walk later.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> PHASE-047 can't close yet: some checks need you to walk them, one decision is still open, and FEAT-0172 needs your call. What do you want to do next?
> → Accept — option 2: Accept ADR-0046: Accept ADR-0046, so FEAT-0176's remaining task can go ahead.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> Card 62491ff16b48 and ADR-0046 still wait for you in the cockpit, and the stop check keeps firing until PHASE-047 can close. Close FEAT-0172 without your walk of TST-0106 to TST-0114?
> → Accept — option 1: Close it now: Close FEAT-0172 now. The TST-0106 to TST-0114 checks stay active for you to walk later.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> Should FEAT-0172 close now, without waiting for your walk of the TST-0106 to TST-0114 checks? (Cards 62491ff16b48 and 5618b043b8c6 also ask this; ADR-0046 is a separate decision.)
> → Accept — option 1: Close it now: FEAT-0172 closes now. The checks stay active so you can walk them later.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> Three cards in your bar ask whether FEAT-0172 can close without your walk of TST-0106 to TST-0114, and ADR-0046 waits under Decide. What would you like to do?
> → Accept — option 1: Close FEAT-0172 now: FEAT-0172 closes; TST-0106 to TST-0114 stay active for your walk later.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> Which suggestion should go in the prompt box?
> → Accept — option 1: close FEAT-0172 without my walk: Suggest that FEAT-0172 closes now, with TST-0106 to TST-0114 left active for a later walk.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> Which suggestion should go in the prompt box?
> → Accept — option 1: /goal: End the goal, since only Edwin's walks remain.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> Suggestion mode is asking me to type a suggestion for your prompt box. Under ISS-0330, a background loop like this one probably files the duplicate cards in your bar. I'm writing this here so the issue has evidence: this request came while the goal's stop check was looping. Should the next step be to triage ISS-0330 now?
> → Accept — option 2: Leave it for later: ISS-0330 stays at triage; nothing changes now.

> [!note] Answered in the bar, asked by agent:claude — 2026-10-30 (user:edwin)
> Which suggestion should go in the prompt box?
> → Accept — option 1: /goal (clear it): Suggest clearing the goal, since only Edwin's walks remain.

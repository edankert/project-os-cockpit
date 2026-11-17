---
type: "[[issue]]"
id: ISS-0331
aliases: ["ISS-0331"]
title: "An agent's question that has gone out of date stays in the bar, and answering it writes a line into an unrelated note"
status: triage
phase: ""
owner: user:edwin
created: 2026-11-17
updated: 2026-11-17
source: ["Claude session c8c36ef7-8469-41f9-8043-c0b86e3f3564, 2026-11-17, cards 8c1190c0b9b3 and 8080bcf472aa"]
reported_by: user:edwin
question: "Two changes, either or both: (A) let an agent withdraw a card it filed, closing it with no line in the note; (B) when a card's note was inferred rather than named, Decline writes no Decision record line. Recommendation: both. A alone still leaves Decline on an inferred note writing the wrong record when Edwin answers before the agent withdraws."
severity: medium
component: cockpit-server
parent: ""
related: ["[[FEAT-0173]]", "[[FEAT-0172]]", "[[ISS-0330]]", "[[DES-0018]]"]
tests: []
---

# An out-of-date question stays in the bar, and answering it writes into an unrelated note

## Problem

**When an agent's question in the bar goes out of date, the agent cannot take it back, so Edwin has to answer a question that no longer matters.** If the question came from Claude Code's question dialog, the card is attached to a note the agent guessed, usually the snapshot's focus item. Answering it, even with Decline, then writes a dated line into that note's Decision record, about something the note is not about.

> [!quote] As reported — 2026-11-17 (user:edwin)
> I think there is still an old question in the bar?
>
> will I just decline?
>
> file the issue

## What happened

1. The agent asked by question dialog whether to fix `snapshot-query.py` upstream so it reads the legacy `path:` key. The plugin filed it as card 8c1190c0b9b3. The dialog names no note, so the card was attached to FEAT-0168, the snapshot's focus item, a feature about the overview's layout.
2. In the terminal, Edwin chose a different fix: rename the keys in `SNAPSHOT.yaml` (commit 32992f5e). The card's question was now out of date.
3. The agent had no way to close the card. Edwin saw it still waiting in the bar and asked whether to decline it.
4. Declining would append "Answered in the bar, asked by …" with the question and "Decline" to FEAT-0168's Decision record. Nothing in that line concerns FEAT-0168.

The second card from the same session, 8080bcf472aa, about the same rename in three other repos, is also attached to FEAT-0168 and has the same problem.

## Repro

1. In a session whose `cockpit` command is not on the PATH, ask anything with the question dialog. The plugin turns it into a card on the last focused note or the snapshot's focus item.
2. Try to withdraw that card as the agent. There is no `cockpit` subcommand for it, and `POST /api/cockpit/cards/row/withdraw` refuses a card an agent asked.
3. Answer it with Decline in the bar. Look at the focus item's note: it has a new Decision record line about the question.

## Expected

- An agent can withdraw a card it filed when the question no longer applies, and the withdrawal writes nothing into the note.
- A question about something the inferred note is not about does not leave a decision line in that note.

## Actual

- Only Edwin can close an agent's card, and only by answering it.
- Every answer except Later writes a Decision record line into the card's note, whether the agent named that note or the plugin guessed it.

## Evidence

- The withdraw endpoint closes only cards the overview asked for: `src/project_os_cockpit/server.py:3424` (`_serve_card_row_withdraw`, "an agent's is refused"), via `card_rows.withdraw` with `ASKER = cards_mod.ROW_ASKER` (`src/project_os_cockpit/card_rows.py:56`).
- An answered card is written into its note: `src/project_os_cockpit/server.py:3375` (`note_writes.append_decision`, "Answered in the bar, asked by …"). The module docstring of `src/project_os_cockpit/cards.py` states the rule: "An answer is written into the note as a dated Decision record line."
- The dialog's note is inferred: `desktop/plugin/claude-code/hooks/register.ts:347` (`dialogNotes`: the last focused note, then the snapshot's focus item), decided in TASK-0766.
- FEAT-0173 already records that "an inferred note can be the wrong one" and points agents to `cockpit ask --note`. In this session `cockpit` was not installed (`cockpit not found`), so the dialog was the only way to ask. Even with `--note`, this question had no note to name: it concerned a script and a data fix with no item of its own.

## Sibling search

Searched `docs/issues/` for "withdraw" and "focus item". One related issue: ISS-0330, where question cards appear that the session's agent never asked. It involves the same dialog-to-card hook but is a different defect, cards nobody asked rather than cards that cannot be withdrawn or land on the wrong note. Not a second instance of one kind, so no rule-ADR is proposed.

## Risk scan

No trigger applies: no new dependency, environment variable, path, long-running step or credential.

## Next Actions

- [ ] Edwin decides between A, B or both (the `question:` above).
- [ ] Then a task under FEAT-0173: an agent-side withdraw (`cockpit ask --withdraw <card>` or a sidecar route that accepts the asking session's own card) and/or the Decline rule for inferred notes, with tests.
- [x] Edwin answered both cards on 2026-11-17. The bar wrote both answers into FEAT-0168; they were moved to the Decision record below the same day, and FEAT-0168 was restored to its previous text.

## Decision record

These two answers were written by the bar into FEAT-0168, the note the cards were attached to, and moved here on 2026-11-17 because they concern this issue's cards, not FEAT-0168. They are the occurrence this issue describes.

> [!note] Answered in the bar, asked by agent:claude — 2026-11-17 (user:edwin)
> snapshot-query.py prints "(no file)" for the 75 SNAPSHOT.yaml entries that record their note's location under `path:` instead of `file:` (ADR-0007 is one). The script is template-owned, and the upstream copy in ~/Dev/repos/project-os has the same bug. Should I fix it upstream now: make `record()` accept either key, add a test, then sync the cockpit?
> → Decline

> [!note] Answered in the bar, asked by agent:claude — 2026-11-17 (user:edwin)
> This project's 75 snapshot entries now use `file:` (commit 32992f5e). Three other repos still use the old `path:` key: yourtrainer-mcp (61 entries, nothing uncommitted), your-health (331) and your-applications.com (148). The last two each have someone's uncommitted SNAPSHOT.yaml edits. Which should I rename and commit locally (no push)?
> → Accept — option 2: All three now: Rename in all three. In the two dirty repos the rename lands on top of the uncommitted edits, and I commit only the key rename, leaving the rest unstaged.

---
type: "[[change]]"
id: CHG-20261117-An-Agent-Takes-Back-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing
title: "An agent takes back a question of its own that has gone out of date, and declining a question whose note was guessed writes nothing into that note"
status: merged
owner: user:edwin
created: 2026-11-17
updated: 2026-11-17
source: ["[[TASK-0816-An-Agent-Withdraws-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing]]"]
commit: ""
pr: ""
impacts: ["src/project_os_cockpit/cards.py", "src/project_os_cockpit/server.py", "src/project_os_cockpit/cli.py", "desktop/src/renderer/answer-bar.ts", "desktop/src/renderer/renderer.ts", "desktop/plugin/claude-code/hooks/register.ts"]
platforms: []
issues: ["[[ISS-0331]]"]
features: ["[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261029-F-An-Agent-Asks-Through-The-Bar-And-The-Answer-Comes-Back-As-A-Prompt]]"]
---

# An agent takes back an out-of-date question, and declining a guessed note writes nothing

## Summary

An agent can now take back a question it asked in the bar once the question no longer applies. It runs `cockpit withdraw <card> --reason "<why>"`. The card leaves the bar and nothing is written into its note. Before this change, an out-of-date question stayed in the bar until Edwin answered it, and the answer was written into the note.

Separately, pressing Decline on a question from Claude Code's question dialog no longer writes a line into the note the cockpit guessed for it. The dialog names no note, so the cockpit picks the note last focused or the snapshot's focus item. A Decline there recorded a question the note was not about. On 2026-11-17 two such lines landed in FEAT-0168, the overview feature, about a key rename that had nothing to do with it ([[ISS-0331]] has the occurrence).

## What changed

- **`cockpit withdraw`** is a new command. It takes back a card only when the same Claude session asked it. The session comes from `$CLAUDE_CODE_SESSION_ID` unless `--session` gives one. It is refused, with a message saying why, for a card another session asked, a card no session asked, a card the overview asked for (those leave when their row does), and a card already answered, lapsed or withdrawn. The refusal for an answered card names the note the answer went into. An edit card Edwin has accepted stays open until the agent makes the edit; withdrawing it is refused too, because his acceptance would otherwise be lost unrecorded (found by the independent review the same day).
- **The sidecar** has a new route, `POST /api/cockpit/cards/withdraw`, reachable only from this Mac like the other card routes. It marks the card `withdrawn`, keeps the reason, and tells the bar to redraw.
- **`cockpit ask`** and **the question-dialog message** now say how to take the card back, with the card's ID.
- **A Decline on a guessed note** is still an answer: the card leaves the bar and the session receives it. Only the Decision record line is skipped. Every answer now carries `into_note`, false in this one case. The session is told "It is not written into FEAT-0168: the question dialog names no note, so the cockpit guessed that one…", and the bar's status line says "Declined; nothing written into FEAT-0168, which was only a guess".
- Accept, Change and Reply on a guessed note still write their line, because they carry a decision someone may need to find. Decline on a note the agent named still writes its line.

## Impact

- **Sidecar**: `CardStore.withdraw`, `note_was_guessed`, `goes_into_note` in `cards.py`; `_serve_card_withdraw` in `server.py`.
- **CLI**: `cockpit withdraw`.
- **Desktop**: the status line after an answer moves into `barAnsweredStatus` in `answer-bar.ts`, so it can be tested.
- **Plugin**: the question-dialog message names the withdraw command; its last sentence is unchanged.
- **Capability register**: `cli.withdraw` is new; `cli.ask`, `shell.agents.cards` and `shell.agents.claude-plugin` gain dated lines.
- Takes effect at the next cockpit restart.

## Verification

- `tests/test_card_withdraw.py` (13 tests) sends real requests to a sidecar and reads the note file back. Eleven deliberate breaks of the new rules (for example, removing the session check or always writing the Decline) each made at least one of these tests fail.
- The card, row, delivery and CLI tests pass unchanged (245).
- The full Python suite passes (2,718). `tests/test_remote_peer_refusal.py` counts the routes only this Mac may call; its two counts rise by one for the withdraw route (40 guarded routes, 49 guard calls), and its sweep sends the new route a request from another machine, which is refused.
- `desktop/tests/answer-bar.test.mjs` gains a test for the four status lines; the desktop suite passes (530).
- The plugin's dialog test checks the withdraw command is named and the message still ends "then end your turn."; the plugin suite passes (83).

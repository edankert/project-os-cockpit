---
type: "[[task]]"
id: TASK-0763
aliases: ["TASK-0763"]
title: "cockpit ask files a card from any terminal, and --wait waits for the answer"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'What the agent does'"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "M"
due: ""
depends: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]"]
blocks: ["[[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar]]", "[[TASK-0768-The-Rule-For-Asking-Is-Proposed-Upstream-And-The-Acceptance-Check-Is-Written]]"]
related: []
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# Cockpit ask files a card from any terminal, and --wait waits for the answer

An agent has no command to file a card today; it would have to post JSON to the sidecar by hand. `cockpit ask` sits beside `cockpit focus` and does it.

## Definition of Done
- [x] `cockpit ask --note REQ-0109 --quote "…" --option "A" --option "*B" --option "C" "Which entitlement?"` files a card. A leading `*` marks the agent's proposal: the option reads "B (proposed)", so the bar shows it and the Decision record line keeps it.
- [x] `--heading` can stand in for `--quote`. `--assume "<assumption>"` sets what happens if Edwin does not answer (FEAT-0178). `--reserved` and `--destructive` mark a card that must never lapse.
- [x] Several questions can go as one card. The form is `--json <file>` (`-` reads standard input), carrying the card's fields as `POST /api/cockpit/cards` takes them, with flags given on the command line overriding them. Reason: with repeated `--question` groups, argparse cannot say which `--option` belongs to which question, and every new field of a card would need a new flag. The JSON form also lets FEAT-0174 send a proposed edit (`kind`, `payload`) without a new flag; a test sends a `payload` through it.
- [x] With no `--note`, the command exits 2 and says a card must name the note it is about, with `--note`; nothing is posted. With a note the project does not have, it exits 1 and prints the sidecar's message.
- [x] The card carries the asking session's ID. `cockpit focus` sends none, so the command reads `CLAUDE_CODE_SESSION_ID`, which Claude Code sets in every command its Bash tool runs; `--session` names another. `asked_by` is `agent:claude` inside Claude Code.
- [x] `--wait` keeps the agent in its turn until the card is answered or lapses, then prints the answer. Ctrl-C leaves the card open and exits 130. While it waits, the answer is not also typed in as a prompt; once it stops looking (10 s), the answer is typed in as usual.
- [x] `tests/test_cli_ask.py` covers each line, against a real sidecar as `tests/test_cards.py` does (11 tests).

## What was built
- `cli.py`: `cmd_ask`, with all of its arguments in `_ask_parser` (one function, so TASK-0777's `--widget` adds one line there) and the card built in `_ask_body`.
- `server.py`: `GET /api/cockpit/cards?card_id=<id>` answers one card, or 404. With `&waiting=1` it notes that the asking agent is still waiting, and `after_card_answer` then marks the answer `not-sent` instead of typing it in a second time.

## Files it touches
- `src/project_os_cockpit/cli.py`: `cmd_ask` and its parser, beside `cmd_focus` and `p_focus`.
- `src/project_os_cockpit/server.py`: `_serve_cards` answers one card by `?card_id=`, for `--wait`. A few lines.
- `tests/test_cli_ask.py` (new).

## Notes
- Until this reaches the `cockpit` on an agent's PATH, the command does not exist there. The live run on 2026-10-29 found exactly that: the `cockpit` in the cockpit repo's `.venv` was the main checkout's, without `ask`, and the agent fell back to its question dialog, which TASK-0766 turned into a card.
- `tools/cockpit/` is a delivery copy of this package, in this repo and in the fleet. It is not edited by hand; it reaches the fleet through `release-to-project-os.sh`.
- `--widget` is added to the same parser later, by TASK-0777.

---
type: "[[task]]"
id: TASK-0763
aliases: ["TASK-0763"]
title: "cockpit ask files a card from any terminal, and --wait waits for the answer"
status: backlog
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
tests: []
---

# Cockpit ask files a card from any terminal, and --wait waits for the answer

An agent has no command to file a card today; it would have to post JSON to the sidecar by hand. `cockpit ask` sits beside `cockpit focus` and does it.

## Definition of Done
- [ ] `cockpit ask --note REQ-0109 --quote "…" --option "A" --option "*B" --option "C" "Which entitlement?"` files a card. A leading `*` marks the agent's proposal.
- [ ] `--heading` can stand in for `--quote`. `--assume "<assumption>"` sets what happens if Edwin does not answer (FEAT-0178). `--reserved` and `--destructive` mark a card that must never lapse.
- [ ] Several questions can go as one card. Choose one form (repeated `--question` groups, or `--json <file>` carrying the card's fields) and write the reason here. The JSON form also lets FEAT-0174 send a proposed edit without a new flag.
- [ ] With no `--note`, the command exits non-zero and says a note is required. With a note the project does not have, it prints the sidecar's message.
- [ ] The card carries the asking session's id, found the way `cockpit focus` finds it.
- [ ] `--wait` keeps the agent in its turn until the card is answered or lapses, then prints the answer. Ctrl-C leaves the card open.
- [ ] `tests/test_cli_ask.py` covers each line, against a real sidecar as `tests/test_cards.py` does.

## Files it touches
- `src/project_os_cockpit/cli.py`: `cmd_ask` and its parser, beside `cmd_focus` and `p_focus`.
- `src/project_os_cockpit/server.py`: `_serve_cards` answers one card by `?card_id=`, for `--wait`. A few lines.
- `tests/test_cli_ask.py` (new).

## Notes
- `tools/cockpit/` is a delivery copy of this package, in this repo and in the fleet. It is not edited by hand; it reaches the fleet through `release-to-project-os.sh`.
- `--widget` is added to the same parser later, by TASK-0777.

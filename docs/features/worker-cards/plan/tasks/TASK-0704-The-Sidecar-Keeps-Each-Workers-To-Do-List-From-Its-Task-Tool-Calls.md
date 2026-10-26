---
type: "[[task]]"
id: TASK-0704
aliases: ["TASK-0704"]
title: "The sidecar keeps each Claude worker's to-do list, read from its task tool calls at PreToolUse, and serves it per worker on /api/cockpit/state"
status: backlog
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-26
updated: 2026-10-26
source: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
parent: "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0705-A-Worker-Cards-Third-Line-Draws-Its-To-Do-List-As-Squares]]", "[[TASK-0710-The-Overviews-Centre-Opens-On-Now-In-Detail]]"]
related: []
tests: ["[[TST-0103-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
---

# The sidecar keeps each Claude worker's to-do list, read from its task tool calls at PreToolUse, and serves it per worker on /api/cockpit/state

New data: the sidecar reads the to-do list a Claude worker keeps with its task tools, which pass through the PreToolUse hook the sidecar already receives, and serves it per worker. Python only; needs no answer from Edwin.

## Definition of Done

- [ ] A real PreToolUse payload for each task tool the installed Claude Code sends (its name and input) is captured from a cockpit session, stripped of anything private, and checked in as a test fixture. The change note names the Claude Code version.
- [ ] `agent_hooks.py` keeps, per worker (main or the agent its `agent_id` names), the latest to-do list: each entry's text and state, done, in progress or not started, in order. A whole-list call replaces the list; a per-entry create or update changes one entry.
- [ ] An entry whose text names a project-os ID carries that ID, so a square can open the note.
- [ ] `/api/cockpit/state` serves the list on each worker as `todos`. A worker with no list has none, not an empty list, so the renderer can use the notes-touched fallback.
- [ ] A finished agent keeps its list until the next prompt, like its tickets.
- [ ] Input of an unknown shape is ignored with one log line and never breaks the hook (RISK-0014).
- [ ] Tests: a whole-list call; a create then two updates; an agent's list kept apart from main's; an unknown tool shape ignored; a list kept after the agent stops and cleared at the next prompt. A mutation that drops the state mapping fails one.
- [ ] The capability register (`docs/reference/cockpit-capability-register.md`) gets a row for the to-do list on `/api/cockpit/state`, in the same commit as this task's change note (CLAUDE.md, "A sibling application tracks this cockpit's capability").

## Steps

- [ ] Read `AgentSessionTracker` and how TASK-0690 records tickets per worker at PreToolUse.
- [ ] Capture the payloads before writing the parser; do not write it from memory of the tool's shape.
- [ ] Add the list beside the tickets in the per-worker record.

## Notes

- Codex exposes no to-do list; its workers get none.
- The red "waiting on you" state is not a to-do state. It comes from a held permission prompt (FEAT-0167, decision 3).

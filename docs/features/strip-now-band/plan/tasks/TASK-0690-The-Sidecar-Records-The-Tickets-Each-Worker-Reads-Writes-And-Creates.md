---
type: "[[task]]"
id: TASK-0690
aliases: ["TASK-0690"]
title: "The sidecar records, for the main session and for each agent, the ticket notes it reads, writes and creates, and serves them with the session"
status: doing
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-25
updated: 2026-10-25
source: ["[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]", "Edwin 2026-10-25: 'the row needs to show the tickets it reads, writes and creates (as it happens)'"]
parent: "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0691-The-Sidecar-Names-The-Item-The-Session-Works-On-Now]]", "[[TASK-0692-The-Strip-Is-Redrawn-As-A-Now-Trail-And-One-Row-Per-Worker]]"]
related: ["[[TASK-0689-A-Session-Says-Which-Agents-It-Has-Running-And-What-It-Is-Running]]", "[[ISS-0327-The-Session-List-Does-Not-Say-Which-Agents-A-Session-Has-Running-Or-What-Command-It-Is-Running]]"]
tests: ["[[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches]]"]
---

# The sidecar records the tickets each worker reads, writes and creates

The sidecar keeps, for the main session and for each agent separately, which ticket notes that worker read, wrote and created, and when. It serves them with the session, where `agents` and `running` already are. This is Python only, needs no answer from Edwin, and can start now.

A **worker** is the main session or one agent it started. A **ticket** is a note whose file name starts with a project-os ID, such as `TASK-0683-….md`.

## Definition of Done

- [ ] A PreToolUse for Read or NotebookRead records a **read** of the ticket it names, on the worker the call belongs to: the agent named by `agent_id`, or the main session when there is none.
- [ ] A PreToolUse for Edit, MultiEdit, NotebookEdit or Write to a file that exists records a **write**. A Write to a path that does not exist yet records a **create**. A Codex `apply_patch` records a write per `Update File` and a create per `Add File`.
- [ ] A ticket is recognised by the note ID in its file name, with the prefixes in `_WORK_NOTE_PREFIXES`, wherever the file sits. An agent with `isolation: worktree` writing outside the docs root is therefore counted.
- [ ] Each worker's record holds, per ticket: the ID, the docs-relative path when there is one, which of read, write and create happened, and the time of the first and last of each. The list is bounded, like the session's file list (`FILES_MAX`).
- [ ] `/api/cockpit/sessions` and `/api/cockpit/state` serve the records: the main session's tickets, and each entry in `agents` with its own tickets. An agent that has stopped is served for about 60 seconds after its SubagentStop, in a separate list marked done with its end time, and then dropped.
- [ ] Every field these routes serve today keeps its meaning. `agents` still lists only running agents (ISS-0327's contract, which Deck reads). `files`, `work_notes` and `work_ts` still count every edit in the session, an agent's included (assumption 1).
- [ ] Tests in `tests/test_agent_hooks.py` (or a new file beside it): a read, a write and a create on the main session; the same three on an agent; a worktree path; a non-ticket file ignored; a finished agent served and then dropped; the existing fields unchanged. A mutation that credits an agent's call to the main session fails a test.

## Steps

- [ ] Read `_track_work_locked` and `_work_view` (ISS-0327, TASK-0689) and the `PreToolUse` branch that calls `_record_file_locked`.
- [ ] Add a per-worker ticket record beside `_record_file_locked`, keyed by `agent_id` or by the main session. Leave `_record_file_locked` crediting the session as it does.
- [ ] Decide create against write at PreToolUse with a filesystem check on the absolute path. A PostToolUse adds nothing new; pair it through `tool_use_id` if a step needs it, since it may not carry `agent_id`.
- [ ] Keep a stopped agent's record with an end time; drop it from the served answer after about 60 seconds.
- [ ] Add the fields to the two routes; update the route docstrings.

## Notes

- **Assumption 1, open to dispute.** The session-level lists keep counting agents' edits, as they do today. The progress rail (FEAT-0038) and Deck read them, and changing what they mean belongs with TASK-0692, which removes the in-flight boxes from the strip. Only the new per-worker records separate the main session from its agents.
- **Assumption 2.** The shape of the new fields is the implementer's call. One that fits: `tickets: [{id, rel, reads, writes, created, first, last}]` on the session and on each agent, and `agents_done: [{id, type, description, started, ended, tickets}]`.
- **Known limit.** A read through Bash (`cat`, `rg`, `sed -n`) is not a file read the sidecar can see. Say so in the change note; do not parse shell commands, as `_codex_patch_paths` already refuses to.
- DES notes are not in `_WORK_NOTE_PREFIXES`. Keep the one set; adding DES is a separate change if Edwin wants designs counted.

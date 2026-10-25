"""The item the main session works on now, as a trail (FEAT-0163 / TASK-0691).

Each test fails when one promise breaks:

- the Now item is the ticket the main session last wrote or created in its
  current prompt that is not finished; otherwise the one it last wrote or
  created; otherwise the snapshot's focus item;
- an agent's tickets, a read and a change note never choose it;
- the trail is the item, its parent and its phase, a task with no `phase:`
  taking its feature's;
- the answer says whether the item is the focus item and names the focus
  item when it is not;
- an agent working in another phase or feature is named with it.
"""

from __future__ import annotations

import json
import threading
import urllib.request
from pathlib import Path

from project_os_cockpit.agent_hooks import AgentSessionTracker
from project_os_cockpit.index import Index
from project_os_cockpit.now_trail import now_payload
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

PROMPT = "2026-10-25T10:00:00.000+00:00"
BEFORE = "2026-10-25T09:00:00.000+00:00"
AFTER = "2026-10-25T10:05:00.000+00:00"
LATER = "2026-10-25T10:09:00.000+00:00"

NOTES = {
    "phases/PHASE-0001-Now.md": ("phase", "PHASE-0001", "The phase being worked on", "active", {}),
    "phases/PHASE-0002-Later.md": ("phase", "PHASE-0002", "A later phase", "planned", {}),
    "features/f/FEAT-0001-Strip.md": ("feature", "FEAT-0001", "The strip", "doing", {"phase": "[[PHASE-0001-Now]]"}),
    "features/f/plan/tasks/TASK-0001-Row.md": ("task", "TASK-0001", "The row", "doing", {"parent": "[[FEAT-0001-Strip]]"}),
    "features/f/plan/tasks/TASK-0002-Done.md": ("task", "TASK-0002", "Finished work", "done", {"parent": "[[FEAT-0001-Strip]]"}),
    "features/g/FEAT-0002-Other.md": ("feature", "FEAT-0002", "Another feature", "planned", {"phase": "[[PHASE-0002-Later]]"}),
    "features/g/plan/tasks/TASK-0003-Elsewhere.md": ("task", "TASK-0003", "Work elsewhere", "backlog", {"parent": "[[FEAT-0002-Other]]"}),
    "issues/ISS-0001-Loose.md": ("issue", "ISS-0001", "An issue with no phase", "open", {}),
    "changes/CHG-20261025-Done.md": ("change", "CHG-20261025-Done", "A change note", "merged", {}),
}


def _index(tmp_path: Path) -> Index:
    docs = tmp_path / "docs"
    for rel, (kind, nid, title, status, extra) in NOTES.items():
        path = docs / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        lines = [f"type: {kind}", f"id: {nid}", f'title: "{title}"', f"status: {status}"]
        lines += [f'{k}: "{v}"' for k, v in extra.items()]
        path.write_text("---\n" + "\n".join(lines) + "\n---\n\n# " + title + "\n", encoding="utf-8")
    (tmp_path / "SNAPSHOT.yaml").write_text(
        'focus:\n  phase: "PHASE-0001"\n  feature: "FEAT-0001"\n  task: ""\n  note: "2026-10-25: test"\n',
        encoding="utf-8",
    )
    return Index.build(docs)


def _ticket(nid: str, how: str = "write", at: str = AFTER) -> dict:
    return {"id": nid, "first": at, "last": at, how: {"first": at, "last": at, "count": 1}}


def _session(*tickets: dict, agents: list | None = None) -> dict:
    return {"prompt_started": PROMPT, "tickets": list(tickets), "agents": agents or [], "agents_done": []}


def _ids(now: dict) -> tuple:
    return tuple((now.get(k) or {}).get("id") for k in ("phase", "parent", "item"))


def test_the_ticket_written_this_prompt_is_the_now_item(tmp_path: Path) -> None:
    now = now_payload(_index(tmp_path), _session(_ticket("TASK-0001")))
    assert now["source"] == "prompt"
    # A task with no `phase:` takes its feature's.
    assert _ids(now) == ("PHASE-0001", "FEAT-0001", "TASK-0001")
    assert now["item"]["title"] == "The row"
    assert now["item"]["status"] == "doing"
    assert now["parent"]["rel"] == "features/f/FEAT-0001-Strip.md"


def test_the_newest_write_wins_and_a_read_never_chooses(tmp_path: Path) -> None:
    session = _session(
        _ticket("TASK-0003", how="read", at=LATER),
        _ticket("ISS-0001", at=LATER),
        _ticket("TASK-0001", at=AFTER),
    )
    assert now_payload(_index(tmp_path), session)["item"]["id"] == "ISS-0001"


def test_a_finished_ticket_written_this_prompt_is_skipped(tmp_path: Path) -> None:
    session = _session(_ticket("TASK-0002", at=LATER), _ticket("TASK-0001", at=AFTER))
    now = now_payload(_index(tmp_path), session)
    assert (now["source"], now["item"]["id"]) == ("prompt", "TASK-0001")


def test_with_nothing_written_this_prompt_the_last_write_is_the_now_item(tmp_path: Path) -> None:
    now = now_payload(_index(tmp_path), _session(_ticket("TASK-0003", at=BEFORE)))
    assert (now["source"], now["item"]["id"]) == ("session", "TASK-0003")


def test_with_no_write_the_focus_item_is_the_now_item(tmp_path: Path) -> None:
    index = _index(tmp_path)
    for session in (None, _session(), _session(_ticket("TASK-0001", how="read"))):
        now = now_payload(index, session)
        assert now["source"] == "focus"
        # The most specific slot the snapshot names; its task slot is empty.
        assert _ids(now) == ("PHASE-0001", None, "FEAT-0001")
        assert now["is_focus"] is True
        assert now["focus"] is None


def test_a_change_note_never_chooses(tmp_path: Path) -> None:
    index = _index(tmp_path)
    session = _session(_ticket("CHG-20261025-Done", at=LATER), _ticket("TASK-0001", at=AFTER))
    assert now_payload(index, session)["item"]["id"] == "TASK-0001"
    # Nor as the session's last write, where no status rule would skip it.
    session = _session(_ticket("CHG-20261025-Done", at=BEFORE), _ticket("TASK-0003", at="2026-10-25T08:00:00+00:00"))
    assert now_payload(index, session)["item"]["id"] == "TASK-0003"


def test_an_agents_later_write_does_not_choose(tmp_path: Path) -> None:
    agents = [{"id": "a1", "tickets": [_ticket("TASK-0003", at=LATER)]}]
    now = now_payload(_index(tmp_path), _session(_ticket("TASK-0001", at=AFTER), agents=agents))
    assert now["item"]["id"] == "TASK-0001"


def test_off_focus_work_names_the_focus_item(tmp_path: Path) -> None:
    now = now_payload(_index(tmp_path), _session(_ticket("ISS-0001")))
    assert _ids(now) == (None, None, "ISS-0001")
    assert now["is_focus"] is False
    assert now["focus"]["id"] == "FEAT-0001"


def test_an_agent_in_another_phase_is_named_and_one_on_the_trail_is_not(tmp_path: Path) -> None:
    agents = [
        {"id": "a1", "tickets": [_ticket("TASK-0003")]},
        {"id": "a2", "tickets": [_ticket("TASK-0001", how="read")]},
        # A ticket on the trail keeps an agent off the list, whatever else it reads.
        {"id": "a3", "tickets": [_ticket("FEAT-0001", how="read"), _ticket("TASK-0003", how="read")]},
    ]
    now = now_payload(_index(tmp_path), _session(_ticket("TASK-0001"), agents=agents))
    assert set(now["agents"]) == {"a1"}
    assert [p["id"] for p in now["agents"]["a1"]["phases"]] == ["PHASE-0002"]
    assert [f["id"] for f in now["agents"]["a1"]["features"]] == ["FEAT-0002"]


def test_an_agents_edit_does_not_move_the_now_item(tmp_path: Path) -> None:
    # Through the tracker, so the session's shape is the one it serves.
    index = _index(tmp_path)
    docs = tmp_path / "docs"
    tracker = AgentSessionTracker(docs_root=docs, sessions_path=tmp_path / "sessions.json")

    def send(event: str, **body) -> None:
        tracker.ingest({"hook_event_name": event, "session_id": "s", "agent": "claude", **body})

    send("SessionStart")
    send("UserPromptSubmit", prompt="build it")
    send("PreToolUse", tool_use_id="t1", tool_name="Edit",
         tool_input={"file_path": str(docs / "features/f/plan/tasks/TASK-0001-Row.md")})
    send("PreToolUse", tool_use_id="ta", tool_name="Agent",
         tool_input={"subagent_type": "planner", "description": "plan"})
    send("SubagentStart", agent_id="a1", agent_type="planner")
    send("PreToolUse", tool_use_id="t2", tool_name="Edit", agent_id="a1",
         tool_input={"file_path": str(docs / "features/g/plan/tasks/TASK-0003-Elsewhere.md")})
    now = now_payload(index, tracker.snapshot()["session"])
    assert now["item"]["id"] == "TASK-0001"
    assert [p["id"] for p in now["agents"]["a1"]["phases"]] == ["PHASE-0002"]


def test_the_state_route_serves_the_trail(tmp_path: Path) -> None:
    _index(tmp_path)
    docs = tmp_path / "docs"
    tracker = AgentSessionTracker(docs_root=docs, sessions_path=tmp_path / "sessions.json")
    tracker.ingest({"hook_event_name": "SessionStart", "session_id": "s", "agent": "claude"})
    tracker.ingest({"hook_event_name": "UserPromptSubmit", "session_id": "s", "agent": "claude", "prompt": "go"})
    tracker.ingest({"hook_event_name": "PreToolUse", "session_id": "s", "agent": "claude",
                    "tool_use_id": "t1", "tool_name": "Edit",
                    "tool_input": {"file_path": str(docs / "issues/ISS-0001-Loose.md")}})
    server = DocsServer(docs_root=docs, bind="127.0.0.1", port=0)
    httpd = _NoDNSThreadingHTTPServer(
        ("127.0.0.1", 0),
        _make_handler(server.docs_root, server.index, server.bus,
                      cockpit_state=server.cockpit_state, agent_tracker=tracker),
    )
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        url = f"http://127.0.0.1:{httpd.server_address[1]}/api/cockpit/state"
        with urllib.request.urlopen(url, timeout=5) as r:
            now = json.loads(r.read())["now"]
    finally:
        httpd.shutdown()
    assert (now["source"], now["item"]["id"], now["is_focus"]) == ("prompt", "ISS-0001", False)
    assert now["focus"]["id"] == "FEAT-0001"


def test_tickets_carry_their_title_and_status(tmp_path: Path) -> None:
    from project_os_cockpit.now_trail import enrich_tickets

    session = _session(_ticket("TASK-0001"), _ticket("ISS-0999"),
                       agents=[{"id": "a1", "tickets": [_ticket("FEAT-0002", how="read")]}])
    enrich_tickets(_index(tmp_path), session)
    assert (session["tickets"][0]["title"], session["tickets"][0]["status"]) == ("The row", "doing")
    assert "title" not in session["tickets"][1], "a ticket the index lacks keeps its ID alone"
    assert session["agents"][0]["tickets"][0]["title"] == "Another feature"


def test_nothing_to_name_is_none(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    docs.mkdir()
    assert now_payload(Index.build(docs), None) is None

"""A session says what is on each worker's to-do list (FEAT-0167 / TASK-0704).

The payloads are Claude Code's own, captured from 2.1.311 into
`tests/fixtures/claude_todo_tools_2.1.311.json`. Each test fails when one
promise breaks:

- a `TodoWrite` call replaces the worker's whole list;
- a `TaskCreate` adds one entry, numbered in the call's response, and a
  `TaskUpdate` changes one by that number, wherever in the shared list it is;
- an entry carries its text, its state (`done`, `doing` or `todo`) and the
  project-os ID its text names;
- an agent's entries are its own, kept apart from main's by `agent_id`;
- a worker with no list has no `todos`;
- a call of a shape this cannot read is ignored with one log line, and the
  hook keeps working;
- a finished agent's list stays until the next prompt; main's stays until
  the session ends;
- `/api/cockpit/state` serves it.
"""

from __future__ import annotations

import json
import logging
import threading
import urllib.request
from pathlib import Path

import pytest

from project_os_cockpit import agent_hooks
from project_os_cockpit.agent_hooks import AgentSessionTracker
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

FIXTURE = json.loads(
    (Path(__file__).parent / "fixtures" / "claude_todo_tools_2.1.311.json").read_text(encoding="utf-8")
)
SID = "s-todo"
#: The general-purpose agent in the fixture's `task_tools`.
AGENT = "a4131c219eabaa08d"


@pytest.fixture(autouse=True)
def _fresh_log_memory(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(agent_hooks, "_TODO_SHAPES_LOGGED", set())


def _tracker(tmp_path: Path) -> AgentSessionTracker:
    docs = tmp_path / "docs"
    docs.mkdir()
    tracker = AgentSessionTracker(docs_root=docs, sessions_path=tmp_path / "sessions.json")
    _send(tracker, "SessionStart")
    _send(tracker, "UserPromptSubmit", prompt="plan it")
    return tracker


def _send(tracker: AgentSessionTracker, event: str, **body) -> dict:
    return tracker.ingest({"hook_event_name": event, "session_id": SID, "agent": "claude", **body})


def _replay(tracker: AgentSessionTracker, payloads: list[dict]) -> None:
    for payload in payloads:
        tracker.ingest({**payload, "agent": "claude"})


def _post(tracker, tuid: str, tool: str, tool_input: dict, response=None, agent_id=None) -> dict:
    body = {"tool_use_id": tuid, "tool_name": tool, "tool_input": tool_input}
    if response is not None:
        body["tool_response"] = response
    if agent_id:
        body["agent_id"] = agent_id
    return _send(tracker, "PostToolUse", **body)


def _session(tracker: AgentSessionTracker) -> dict:
    sess = tracker.snapshot()["session"]
    assert sess is not None, "the session is not live"
    return sess


def _squares(todos: list[dict]) -> list[tuple[str, str]]:
    return [(t["text"], t["state"]) for t in todos]


def _main_calls(n: int) -> list[dict]:
    """The first n of main's own calls in the fixture's `task_tools`."""
    return [p for p in FIXTURE["task_tools"] if "agent_id" not in p][:n]


def _start_fixture_agent(tracker: AgentSessionTracker) -> None:
    _send(tracker, "SubagentStart", agent_id=AGENT, agent_type="general-purpose")


def test_a_whole_list_call_replaces_the_list(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    first, second = [p for p in FIXTURE["todo_write"] if p["hook_event_name"] == "PostToolUse"]
    _replay(tracker, [first])
    todos = _session(tracker)["todos"]
    assert _squares(todos) == [
        ("Read TASK-0704", "doing"), ("Write the parser", "todo"), ("Run the tests", "todo"),
    ]
    assert todos[0]["active"] == "Reading TASK-0704"
    _replay(tracker, [second])
    assert _squares(_session(tracker)["todos"]) == [
        ("Read TASK-0704", "done"), ("Write the parser", "doing"), ("Run the tests", "todo"),
    ]
    # A shorter list replaces it, rather than updating it.
    _post(tracker, "tw3", "TodoWrite", {"todos": [{"content": "Ship it", "status": "pending"}]})
    assert _squares(_session(tracker)["todos"]) == [("Ship it", "todo")]


def test_a_create_then_two_updates(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    # Create 1, create 2, then 1 in progress.
    _replay(tracker, _main_calls(6))
    assert _squares(_session(tracker)["todos"]) == [
        ("Read FEAT-0167", "doing"), ("Summarise it", "todo"),
    ]
    # Then 1 completed and 2 completed.
    _replay(tracker, _main_calls(10)[6:])
    assert _squares(_session(tracker)["todos"]) == [
        ("Read FEAT-0167", "done"), ("Summarise it", "done"),
    ]


def test_a_pre_tool_use_changes_no_list(tmp_path: Path) -> None:
    # Only a call that ran changes the list, and only its response numbers a
    # new entry.
    tracker = _tracker(tmp_path)
    _replay(tracker, [p for p in FIXTURE["task_tools"] if p["hook_event_name"] == "PreToolUse"])
    assert "todos" not in _session(tracker)


def test_an_entry_carries_the_note_its_text_names(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _replay(tracker, _main_calls(4))
    first, second = _session(tracker)["todos"]
    assert first["note"] == "FEAT-0167"
    assert "note" not in second
    _post(tracker, "u1", "TaskUpdate", {"taskId": "2", "subject": "Summarise ISS-0301"},
          {"success": True, "taskId": "2", "updatedFields": ["subject"]})
    assert _session(tracker)["todos"][1]["note"] == "ISS-0301"


def test_an_agents_list_is_kept_apart_from_mains(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    calls = FIXTURE["task_tools"]
    first_agent_call = next(i for i, p in enumerate(calls) if p.get("agent_id") == AGENT)
    _replay(tracker, calls[:first_agent_call])
    _start_fixture_agent(tracker)
    _replay(tracker, calls[first_agent_call:])
    sess = _session(tracker)
    assert _squares(sess["todos"]) == [("Read FEAT-0167", "done"), ("Summarise it", "done")]
    (agent,) = sess["agents"]
    assert agent["id"] == AGENT
    assert _squares(agent["todos"]) == [("Check ISS-0301", "done"), ("Report back", "todo")]
    assert agent["todos"][0]["note"] == "ISS-0301"
    # The list is shared: main finishing the agent's entry changes the agent's.
    _post(tracker, "u9", "TaskUpdate", {"taskId": "4", "status": "completed"},
          {"success": True, "taskId": "4", "updatedFields": ["status"]})
    sess = _session(tracker)
    assert _squares(sess["agents"][0]["todos"])[1] == ("Report back", "done")
    assert len(sess["todos"]) == 2


def test_a_worker_with_no_list_has_no_todos(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _start_fixture_agent(tracker)
    sess = _session(tracker)
    assert "todos" not in sess
    assert "todos" not in sess["agents"][0]
    # A list emptied by a whole-list call is no list either.
    _post(tracker, "tw1", "TodoWrite", {"todos": []})
    assert "todos" not in _session(tracker)


def test_one_call_posted_twice_is_recorded_once(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    create = _main_calls(2)[1]
    _replay(tracker, [create])
    # The same post outside the dedup window, as a second capture path would.
    tracker._recent_events.clear()
    _replay(tracker, [create])
    assert _squares(_session(tracker)["todos"]) == [("Read FEAT-0167", "todo")]


def test_a_deleted_entry_goes(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _replay(tracker, _main_calls(4))
    _post(tracker, "u1", "TaskUpdate", {"taskId": "1", "status": "deleted"},
          {"success": True, "taskId": "1", "updatedFields": ["status"]})
    assert _squares(_session(tracker)["todos"]) == [("Summarise it", "todo")]


def test_an_update_that_failed_changes_nothing(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _replay(tracker, _main_calls(4))
    _post(tracker, "u1", "TaskUpdate", {"taskId": "1", "status": "completed"}, {"success": False})
    assert _squares(_session(tracker)["todos"])[0] == ("Read FEAT-0167", "todo")


def test_an_unknown_shape_is_ignored_with_one_log_line(
    tmp_path: Path, caplog: pytest.LogCaptureFixture,
) -> None:
    tracker = _tracker(tmp_path)
    _replay(tracker, _main_calls(4))
    before = _session(tracker)["todos"]
    caplog.set_level(logging.WARNING, logger="project_os_cockpit.agent_hooks")
    odd = [
        ("TodoWrite", {"todos": "three things"}, None),
        ("TaskCreate", {"subject": "No number"}, {"created": True}),
        ("TaskUpdate", {"taskId": "1", "status": "blocked"}, {"success": True}),
        ("TaskUpdate", {"id": "1", "status": "completed"}, {"success": True}),
    ]
    for i, (tool, tool_input, response) in enumerate(odd):
        out = _post(tracker, f"odd{i}", tool, tool_input, response)
        assert out["ok"] and out["state"] == "busy", "an unreadable call broke the hook"
    assert _session(tracker)["todos"] == before
    assert len(caplog.records) == len(odd), [r.getMessage() for r in caplog.records]
    assert all("RISK-0014" in r.getMessage() for r in caplog.records)
    # The same shape again logs nothing more.
    _post(tracker, "odd9", "TodoWrite", {"todos": "three things"})
    assert len(caplog.records) == len(odd)


def test_a_finished_agents_list_stays_until_the_next_prompt(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _replay(tracker, _main_calls(4))
    _start_fixture_agent(tracker)
    _replay(tracker, [p for p in FIXTURE["task_tools"] if p.get("agent_id") == AGENT])
    _send(tracker, "SubagentStop", agent_id=AGENT, agent_type="general-purpose")
    _send(tracker, "Stop")
    sess = _session(tracker)
    (done,) = sess["agents_done"]
    assert _squares(done["todos"]) == [("Check ISS-0301", "done"), ("Report back", "todo")]
    _send(tracker, "UserPromptSubmit", prompt="next")
    sess = _session(tracker)
    assert "todos" not in sess["agents_done"][0], "a finished agent's list outlived the next prompt"
    assert len(sess["todos"]) == 2, "main's list went with the prompt"


def test_mains_list_outlives_a_session_start_and_goes_at_its_end(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _replay(tracker, _main_calls(4))
    # Claude Code sends SessionStart again after a compaction.
    _send(tracker, "SessionStart", source="compact")
    assert len(_session(tracker)["todos"]) == 2
    _send(tracker, "SessionEnd")
    _send(tracker, "SessionStart", source="resume")
    assert "todos" not in _session(tracker)


def test_the_state_route_serves_each_workers_list(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    docs.mkdir()
    (docs / "README.md").write_text("# Hi\n", encoding="utf-8")
    server = DocsServer(docs_root=docs, bind="127.0.0.1", port=0)
    httpd = _NoDNSThreadingHTTPServer(
        ("127.0.0.1", 0),
        _make_handler(server.docs_root, server.index, server.bus,
                      cockpit_state=server.cockpit_state, agent_tracker=server.agent_tracker),
    )
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        tracker = server.agent_tracker
        _send(tracker, "UserPromptSubmit", prompt="plan it")
        calls = FIXTURE["task_tools"]
        first_agent_call = next(i for i, p in enumerate(calls) if p.get("agent_id") == AGENT)
        _replay(tracker, calls[:first_agent_call])
        _start_fixture_agent(tracker)
        _replay(tracker, calls[first_agent_call:])
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/cockpit/state", timeout=3) as resp:
            sess = json.loads(resp.read())["session"]
        assert sess["todos"] == [
            {"state": "done", "text": "Read FEAT-0167", "note": "FEAT-0167", "active": "Reading FEAT-0167"},
            {"state": "done", "text": "Summarise it", "active": "Summarising it"},
        ]
        assert [t["text"] for t in sess["agents"][0]["todos"]] == ["Check ISS-0301", "Report back"]
    finally:
        httpd.shutdown()
        httpd.server_close()

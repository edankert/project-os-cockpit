"""A session says which agents it has running and what it is running now
(ISS-0327 / TASK-0689).

Each test fails when one promise breaks:

- an agent is listed from its `SubagentStart` to its `SubagentStop`, with the
  description of the `Agent` call that started it, and a turn ending does not
  remove it;
- `running` is the main loop's oldest open call, and an agent's own call shows
  on the agent, not the session;
- a call closes at its `PostToolUse` or `PostToolUseFailure`, and the main
  loop's open calls close at `Stop`, `Interrupt` and the next prompt;
- a session that ended, or starts again under the same id, runs nothing.
"""

from __future__ import annotations

from pathlib import Path

from project_os_cockpit.agent_hooks import AgentSessionTracker

SID = "s-1"


def _tracker(tmp_path: Path) -> AgentSessionTracker:
    docs = tmp_path / "docs"
    docs.mkdir()
    tracker = AgentSessionTracker(docs_root=docs, sessions_path=tmp_path / "sessions.json")
    tracker.ingest({"hook_event_name": "SessionStart", "session_id": SID, "agent": "claude"})
    tracker.ingest({"hook_event_name": "UserPromptSubmit", "session_id": SID, "agent": "claude", "prompt": "review it"})
    return tracker


def _send(tracker: AgentSessionTracker, event: str, **body) -> None:
    tracker.ingest({"hook_event_name": event, "session_id": SID, "agent": "claude", **body})


def _pre(tracker, tuid: str, tool: str, agent_id: str | None = None, **tool_input) -> None:
    body = {"tool_use_id": tuid, "tool_name": tool, "tool_input": tool_input}
    if agent_id:
        body["agent_id"] = agent_id
    _send(tracker, "PreToolUse", **body)


def _session(tracker: AgentSessionTracker) -> dict:
    sess = tracker.snapshot()["session"]
    assert sess is not None, "the session is not live"
    return sess


def _start_reviewer(tracker, n: int, description: str) -> None:
    _pre(tracker, f"toolu_agent{n}", "Agent", subagent_type="independent-reviewer", description=description)
    _send(tracker, "SubagentStart", agent_id=f"a{n}", agent_type="independent-reviewer")


def test_an_agent_is_listed_with_its_description_until_it_stops(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "Review FEAT-0162 from the packet")
    _start_reviewer(tracker, 2, "Second reviewer")
    agents = _session(tracker)["agents"]
    assert [(a["id"], a["type"], a["description"]) for a in agents] == [
        ("a1", "independent-reviewer", "Review FEAT-0162 from the packet"),
        ("a2", "independent-reviewer", "Second reviewer"),
    ]
    assert agents[0]["started"]
    _send(tracker, "SubagentStop", agent_id="a1", agent_type="independent-reviewer")
    assert [a["id"] for a in _session(tracker)["agents"]] == ["a2"]


def test_a_turn_ending_does_not_remove_an_agent(tmp_path: Path) -> None:
    # An agent started in the background outlives the turn that started it.
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "background review")
    _send(tracker, "Stop")
    _send(tracker, "UserPromptSubmit", prompt="next")
    assert [a["id"] for a in _session(tracker)["agents"]] == ["a1"]


def test_running_is_the_main_loops_oldest_open_call_and_an_agents_call_is_its_own(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "review")
    _pre(tracker, "toolu_r1", "Bash", agent_id="a1", command="git diff  HEAD~1")
    assert _session(tracker)["agents"][0]["running"]["words"] == "git diff HEAD~1"
    # The Agent call that started a1 is still open on the main loop.
    assert _session(tracker)["running"]["tool"] == "Agent"
    _send(tracker, "PostToolUse", tool_use_id="toolu_agent1", tool_name="Agent")
    assert _session(tracker)["running"] is None, "the reviewer's Bash call is not the session's"
    _pre(tracker, "toolu_m1", "Bash", command="pytest -q tests/test_session_work.py")
    _pre(tracker, "toolu_m2", "Read", file_path="/repo/README.md")
    running = _session(tracker)["running"]
    assert (running["tool"], running["words"]) == ("Bash", "pytest -q tests/test_session_work.py")
    assert running["started"]


def test_a_call_closes_at_its_answer_or_its_failure(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _pre(tracker, "toolu_1", "Bash", command="make")
    _send(tracker, "PostToolUse", tool_use_id="toolu_1", tool_name="Bash")
    assert _session(tracker)["running"] is None
    _pre(tracker, "toolu_2", "Bash", command="false")
    _send(tracker, "PostToolUseFailure", tool_use_id="toolu_2", tool_name="Bash")
    assert _session(tracker)["running"] is None


def test_a_refused_call_closes_when_the_turn_stops_or_is_interrupted(tmp_path: Path) -> None:
    for closer in ("Stop", "Interrupt", "UserPromptSubmit"):
        root = tmp_path / closer
        root.mkdir()
        tracker = _tracker(root)
        _start_reviewer(tracker, 1, "review")
        _pre(tracker, "toolu_r1", "Bash", agent_id="a1", command="ls")
        _pre(tracker, "toolu_denied", "Bash", command="rm -rf build")
        _send(tracker, closer, **({"prompt": "go on"} if closer == "UserPromptSubmit" else {}))
        sess = _session(tracker)
        assert sess["running"] is None, closer
        assert sess["agents"][0]["running"]["words"] == "ls", f"{closer} closed the agent's call"


def test_an_agent_stopping_closes_its_calls(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "review")
    _pre(tracker, "toolu_r1", "Bash", agent_id="a1", command="ls")
    _send(tracker, "SubagentStop", agent_id="a1", agent_type="independent-reviewer")
    # Started again under the same id, it has no call left over. (The
    # transcript path differs, as it would; an identical post within two
    # seconds is dropped as a duplicate.)
    _send(tracker, "SubagentStart", agent_id="a1", agent_type="independent-reviewer",
          transcript_path="/t/a1-again.jsonl")
    assert _session(tracker)["agents"][0]["running"] is None


def test_an_ended_or_restarted_session_runs_nothing(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "review")
    _pre(tracker, "toolu_m1", "Bash", command="sleep 60")
    _send(tracker, "SessionEnd")
    last = tracker.snapshot()["last_session"]
    assert last["agents"] == [] and last["running"] is None
    assert all(s["agents"] == [] and s["running"] is None for s in tracker.sessions_payload())
    _send(tracker, "SessionStart", source="resume")
    sess = _session(tracker)
    assert sess["agents"] == [] and sess["running"] is None, "a resumed session starts empty"


def test_the_session_list_serves_them_while_live(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "review")
    listed = next(s for s in tracker.sessions_payload() if s["session_id"] == SID)
    assert [a["id"] for a in listed["agents"]] == ["a1"]
    assert listed["running"]["tool"] == "Agent"


def test_each_agent_gets_the_description_of_its_own_kind(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _pre(tracker, "toolu_e", "Agent", subagent_type="Explore", description="find the route")
    _pre(tracker, "toolu_r", "Agent", subagent_type="independent-reviewer", description="review it")
    _send(tracker, "SubagentStart", agent_id="r", agent_type="independent-reviewer")
    _send(tracker, "SubagentStart", agent_id="e", agent_type="Explore")
    assert {a["id"]: a["description"] for a in _session(tracker)["agents"]} == {
        "r": "review it", "e": "find the route"}


def test_a_session_resumed_without_an_end_starts_empty(tmp_path: Path) -> None:
    # A crashed CLI sends no SessionEnd; `claude --resume` reuses its id.
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "review")
    _send(tracker, "SessionStart", source="resume")
    sess = _session(tracker)
    assert sess["agents"] == [] and sess["running"] is None


def test_a_session_gone_quiet_serves_nothing(tmp_path: Path) -> None:
    # No SessionEnd: the session stops being live when its last event ages
    # past the live window, and what it was running is no longer claimed.
    tracker = _tracker(tmp_path)
    _start_reviewer(tracker, 1, "review")
    tracker._live_ttl = -1
    listed = next(s for s in tracker.sessions_payload() if s["session_id"] == SID)
    assert listed["agents"] == [] and listed["running"] is None


"""Each agent's context size, cache state and cost (FEAT-0163 / TASK-0700).

Each test fails when one promise breaks:

- an agent's transcript is found beside the session's, and an agent ID
  that is not a plain name never becomes a path;
- the context is the last turn's whole input, a percentage only on the
  session's own model;
- the cost is every turn priced once, the last entry of a turn winning;
- the cost is read incrementally: an appended turn is added, a half-written
  line waits, and a file that shrank is read again;
- an agent with no readable transcript gets no meters;
- the state route serves the meters on a running agent.
"""

from __future__ import annotations

import json
import threading
import urllib.request
from pathlib import Path

import pytest

from project_os_cockpit import session_cache
from project_os_cockpit.agent_hooks import AgentSessionTracker
from project_os_cockpit.agent_meters import agent_transcript, enrich_agents, meters
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

MODEL = "claude-opus-5-5"
OTHER = "claude-haiku-5-5"


def _turn(mid: str, *, read: int = 0, write: int = 0, input_: int = 0, output: int = 0,
          model: str = MODEL, ts: str = "2026-10-26T10:00:00.000Z") -> str:
    usage = {
        "input_tokens": input_, "output_tokens": output,
        "cache_read_input_tokens": read, "cache_creation_input_tokens": write,
        "cache_creation": {"ephemeral_1h_input_tokens": write, "ephemeral_5m_input_tokens": 0},
    }
    entry = {"type": "assistant", "timestamp": ts,
             "message": {"id": mid, "model": model, "usage": usage}}
    return json.dumps(entry) + "\n"


@pytest.fixture(autouse=True)
def _fresh_caches():
    session_cache._SPEND_CACHE.clear()
    session_cache._LIVE_CACHE.clear()
    yield


def test_the_transcript_sits_beside_the_sessions(tmp_path: Path) -> None:
    session = str(tmp_path / "abc.jsonl")
    assert agent_transcript(session, "a9697bca3c8306f44") == str(tmp_path / "abc" / "subagents" / "agent-a9697bca3c8306f44.jsonl")
    for bad in ("../../etc/passwd", "a/b", "", None, 7):
        assert agent_transcript(session, bad) is None
    assert agent_transcript(None, "a1") is None
    assert agent_transcript(str(tmp_path / "abc.txt"), "a1") is None


def test_context_is_the_last_turns_whole_input(tmp_path: Path) -> None:
    path = tmp_path / "agent.jsonl"
    path.write_text(_turn("m1", read=1000, write=500, input_=10, output=99)
                    + _turn("m2", read=200_000, write=1_000, input_=50, output=400))
    got = meters(str(path), MODEL, 1_000_000)
    assert got["context_tokens"] == 201_050
    assert got["context_pct"] == 20
    assert got["model"] == MODEL
    assert got["cache"]["prefix_tokens"] == 201_000


def test_context_is_in_tokens_on_another_model(tmp_path: Path) -> None:
    path = tmp_path / "agent.jsonl"
    path.write_text(_turn("m1", read=50_000, model=OTHER))
    got = meters(str(path), MODEL, 1_000_000)
    assert got["context_tokens"] == 50_000
    assert "context_pct" not in got
    assert "context_pct" not in meters(str(path), OTHER, None)


def test_the_cost_prices_each_turn_once(tmp_path: Path) -> None:
    path = tmp_path / "agent.jsonl"
    # One turn split over two entries; the second carries the final output.
    path.write_text(_turn("m1", read=1_000_000, output=0)
                    + _turn("m1", read=1_000_000, output=1_000_000)
                    + _turn("m2", write=1_000_000, input_=1_000_000))
    # Opus 5.5, $4/MTok in, reads 0.05x (2026-11-20): m1 = 1M read (0.2) + 1M out (20);
    # m2 = 1M 1h write (8) + 1M in (4).
    assert meters(str(path))["cost_usd"] == pytest.approx(32.2)


def test_the_cost_is_read_incrementally(tmp_path: Path) -> None:
    path = tmp_path / "agent.jsonl"
    path.write_text(_turn("m1", input_=1_000_000))
    assert session_cache.spend(str(path)).cost_usd == pytest.approx(4.0)
    whole = _turn("m2", input_=1_000_000)
    with path.open("a") as fh:
        fh.write(whole[:40])                    # half a line: not yet a turn
    assert session_cache.spend(str(path)).turns == 1
    with path.open("a") as fh:
        fh.write(whole[40:])
    got = session_cache.spend(str(path))
    assert (got.turns, got.cost_usd) == (2, pytest.approx(8.0))
    path.write_text(_turn("m9", input_=200_000))   # rewritten, and shorter
    got = session_cache.spend(str(path))
    assert (got.turns, got.cost_usd) == (1, pytest.approx(0.8))


def test_no_transcript_no_meters(tmp_path: Path) -> None:
    session = {"transcript_path": str(tmp_path / "s.jsonl"), "model": MODEL,
               "agents": [{"id": "a1"}], "agents_done": [{"id": "a2"}]}
    sub = tmp_path / "s" / "subagents"
    sub.mkdir(parents=True)
    (sub / "agent-a2.jsonl").write_text(_turn("m1", read=10_000))
    enrich_agents(session)
    assert "meters" not in session["agents"][0]
    assert session["agents_done"][0]["meters"]["context_tokens"] == 10_000
    (sub / "agent-a1.jsonl").write_text("")          # started, no turn yet
    enrich_agents(session)
    assert "meters" not in session["agents"][0]


def test_the_state_route_serves_an_agents_meters(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    docs.mkdir()
    transcript = tmp_path / "s.jsonl"
    transcript.write_text("")
    sub = tmp_path / "s" / "subagents"
    sub.mkdir(parents=True)
    (sub / "agent-a1.jsonl").write_text(_turn("m1", read=100_000, output=2_000))
    tracker = AgentSessionTracker(docs_root=docs, sessions_path=tmp_path / "sessions.json")

    def send(event: str, **body) -> None:
        tracker.ingest({"hook_event_name": event, "session_id": "s", "agent": "claude",
                        "transcript_path": str(transcript), **body})

    send("SessionStart")
    send("UserPromptSubmit", prompt="go")
    send("PreToolUse", tool_use_id="ta", tool_name="Agent",
         tool_input={"subagent_type": "planner", "description": "plan"})
    send("SubagentStart", agent_id="a1", agent_type="planner")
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
            agents = json.loads(r.read())["session"]["agents"]
    finally:
        httpd.shutdown()
    assert [a["id"] for a in agents] == ["a1"]
    assert agents[0]["meters"]["context_tokens"] == 100_000
    # Opus 5.5: 100k read at $0.20/MTok plus 2k out at $20/MTok.
    assert agents[0]["meters"]["cost_usd"] == pytest.approx(0.06)

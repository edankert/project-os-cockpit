"""How a session's cost splits between its main session and its sub-agents.

The main worker card says "main 71% · sub-agents 29% (Opus 21%, Sonnet 8%)",
so Edwin can see whether a session on Fable hands its long work to cheaper
sub-agents or does it all itself. Each test fails when one promise breaks:

- the main session's cost is split by model, and a model change part-way
  is two rows;
- every sub-agent file the session ever wrote counts, by model, with how
  many agents ran on each;
- a missing transcript leaves the split out, a missing `subagents/` is no
  sub-agents, a folder that cannot be listed leaves the split out, and a
  malformed line or an unreadable file is skipped;
- a session with 100 finished sub-agents opens none of their files again
  on the next poll;
- the session the shell polls for its worker cards carries the split as
  `share`.
"""

from __future__ import annotations

import builtins
import json
import os
import threading
import urllib.request
from pathlib import Path

import pytest

from project_os_cockpit import agent_meters, session_cache
from project_os_cockpit.agent_hooks import AgentSessionTracker
from project_os_cockpit.agent_meters import enrich_agents, share
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

FABLE = "claude-fable-5-2"     # $8 per million input tokens
OPUS = "claude-opus-5-5"       # $4
SONNET = "claude-sonnet-5-5"   # $2


def _turn(mid: str, model: str, *, input_: int = 0, output: int = 0) -> str:
    usage = {"input_tokens": input_, "output_tokens": output,
             "cache_read_input_tokens": 0, "cache_creation_input_tokens": 0}
    return json.dumps({"type": "assistant", "timestamp": "2026-11-20T10:00:00.000Z",
                       "message": {"id": mid, "model": model, "usage": usage}}) + "\n"


@pytest.fixture(autouse=True)
def _fresh_stores():
    agent_meters._SHARE_STORE.clear()
    session_cache._SPEND_CACHE.clear()
    session_cache._LIVE_CACHE.clear()
    yield
    agent_meters._SHARE_STORE.clear()


def _session(tmp_path: Path, *lines: str) -> Path:
    path = tmp_path / "s.jsonl"
    path.write_text("".join(lines))
    return path


def _agent(tmp_path: Path, agent_id: str, *lines: str) -> Path:
    sub = tmp_path / "s" / "subagents"
    sub.mkdir(parents=True, exist_ok=True)
    path = sub / f"agent-{agent_id}.jsonl"
    path.write_text("".join(lines))
    return path


def test_a_session_with_no_sub_agents_is_all_main(tmp_path: Path) -> None:
    path = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    assert share(str(path)) == {
        "main": {"cost_usd": 8.0, "by_model": [{"model": FABLE, "cost_usd": 8.0}]},
        "agents": {"count": 0, "cost_usd": 0.0, "by_model": []},
    }


def test_sub_agents_on_two_models_are_counted_by_model(tmp_path: Path) -> None:
    path = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    _agent(tmp_path, "a1", _turn("x1", OPUS, input_=1_000_000))
    _agent(tmp_path, "a2", _turn("y1", SONNET, input_=1_000_000))
    _agent(tmp_path, "a3", _turn("z1", SONNET, input_=250_000), _turn("z2", SONNET, input_=250_000))
    (tmp_path / "s" / "subagents" / "agent-a1.meta.json").write_text("{}")   # not a transcript
    got = share(str(path))
    assert got["main"]["cost_usd"] == 8.0
    assert got["agents"] == {
        "count": 3,
        "cost_usd": 7.0,
        "by_model": [{"model": OPUS, "cost_usd": 4.0, "agents": 1},
                     {"model": SONNET, "cost_usd": 3.0, "agents": 2}],
    }


def test_a_main_session_that_changes_model_has_a_row_for_each(tmp_path: Path) -> None:
    path = _session(tmp_path, _turn("m1", OPUS, input_=1_000_000), _turn("m2", FABLE, input_=1_000_000))
    main = share(str(path))["main"]
    assert main == {"cost_usd": 12.0, "by_model": [{"model": FABLE, "cost_usd": 8.0},
                                                   {"model": OPUS, "cost_usd": 4.0}]}


def test_what_cannot_be_read_is_left_out_or_skipped(tmp_path: Path) -> None:
    assert share(str(tmp_path / "missing.jsonl")) is None
    assert share(None) is None
    assert share(str(tmp_path / "s.txt")) is None
    empty = _session(tmp_path)
    assert share(str(empty)) is None                    # no turn and no agent yet
    path = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    assert share(str(path))["agents"]["count"] == 0     # no subagents/ folder
    # A sub-agent "file" that is a folder cannot be opened, and is skipped.
    _agent(tmp_path, "a1", _turn("x1", OPUS, input_=1_000_000))
    (tmp_path / "s" / "subagents" / "agent-a2.jsonl").mkdir()
    assert share(str(path))["agents"]["count"] == 1


@pytest.mark.skipif(os.geteuid() == 0, reason="root lists any folder")
def test_a_folder_that_cannot_be_listed_leaves_the_split_out(tmp_path: Path) -> None:
    path = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    _agent(tmp_path, "a1", _turn("x1", OPUS, input_=1_000_000))
    sub = tmp_path / "s" / "subagents"
    sub.chmod(0)
    try:
        assert share(str(path)) is None
    finally:
        sub.chmod(0o755)


def test_a_malformed_line_is_skipped(tmp_path: Path) -> None:
    path = _session(tmp_path, "{not json\n", "[1, 2]\n", '{"type": "assistant", "message": "x"}\n',
                    _turn("m1", FABLE, input_=1_000_000))
    _agent(tmp_path, "a1", "\x00\xff garbage\n", _turn("x1", OPUS, input_=500_000))
    got = share(str(path))
    assert got["main"]["cost_usd"] == 8.0
    assert got["agents"]["cost_usd"] == 2.0


def test_finished_sub_agents_are_not_read_again(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    path = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    for n in range(100):
        _agent(tmp_path, f"a{n:03d}", _turn(f"x{n}", SONNET, input_=10_000))
    opened: list[str] = []
    real_open = builtins.open

    def counting_open(file, *args, **kwargs):
        opened.append(str(file))
        return real_open(file, *args, **kwargs)

    monkeypatch.setattr(session_cache, "open", counting_open, raising=False)
    first = share(str(path))
    assert first["agents"]["count"] == 100
    assert len(opened) == 101                    # the session and each agent, once
    opened.clear()
    assert share(str(path)) == first
    assert opened == []                          # nothing changed, nothing opened
    # spend()'s own store, which holds 64, is neither used nor needed.
    assert session_cache._SPEND_CACHE == {}
    # A running agent's new turn is read, and only that file.
    with (tmp_path / "s" / "subagents" / "agent-a007.jsonl").open("a") as fh:
        fh.write(_turn("x7b", SONNET, input_=10_000))
    again = share(str(path))
    assert [Path(p).name for p in opened] == ["agent-a007.jsonl"]
    assert again["agents"]["cost_usd"] == pytest.approx(first["agents"]["cost_usd"] + 0.02)


def test_a_file_ending_in_an_unfinished_line_is_not_read_again(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # A transcript can end in a line with no newline yet. That line is not
    # counted, and the file is not opened again until it changes.
    path = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    with path.open("a") as fh:
        fh.write(_turn("m2", FABLE, input_=1_000_000).rstrip("\n")[:-5])
    opened: list[str] = []
    real_open = builtins.open

    def counting_open(file, *args, **kwargs):
        opened.append(str(file))
        return real_open(file, *args, **kwargs)

    monkeypatch.setattr(session_cache, "open", counting_open, raising=False)
    first = share(str(path))
    assert first["main"]["cost_usd"] == 8.0      # the unfinished turn is not counted
    assert len(opened) == 1
    opened.clear()
    assert share(str(path)) == first
    assert opened == []
    # Once the line is finished the file is read again, from where it stopped.
    with path.open("w") as fh:
        fh.write(_turn("m1", FABLE, input_=1_000_000) + _turn("m2", FABLE, input_=1_000_000))
    assert share(str(path))["main"]["cost_usd"] == 16.0
    assert len(opened) == 1


def test_enrich_agents_puts_the_split_on_the_session(tmp_path: Path) -> None:
    path = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    _agent(tmp_path, "a1", _turn("x1", OPUS, input_=1_000_000))
    session = {"transcript_path": str(path), "model": FABLE, "agents": [], "agents_done": []}
    enrich_agents(session)
    assert session["share"]["agents"]["count"] == 1
    gone = {"transcript_path": str(tmp_path / "gone.jsonl"), "share": {"stale": True}}
    enrich_agents(gone)
    assert "share" not in gone


def test_the_state_route_serves_the_split(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    docs.mkdir()
    transcript = _session(tmp_path, _turn("m1", FABLE, input_=1_000_000))
    _agent(tmp_path, "a1", _turn("x1", OPUS, input_=1_000_000))
    _agent(tmp_path, "a2", _turn("y1", SONNET, input_=1_000_000))
    tracker = AgentSessionTracker(docs_root=docs, sessions_path=tmp_path / "sessions.json")
    for event in ("SessionStart", "UserPromptSubmit"):
        tracker.ingest({"hook_event_name": event, "session_id": "s", "agent": "claude",
                        "transcript_path": str(transcript), "prompt": "go"})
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
            got = json.loads(r.read())["session"]["share"]
    finally:
        httpd.shutdown()
    assert got["main"] == {"cost_usd": 8.0, "by_model": [{"model": FABLE, "cost_usd": 8.0}]}
    assert got["agents"]["count"] == 2
    assert got["agents"]["cost_usd"] == 6.0
